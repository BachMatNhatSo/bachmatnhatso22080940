

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSettings } from './useSettings';
import { WorldCreationState, GameState, GameTurn, CharacterStats, NPC, NPCUpdate, CharacterStat, CharacterStatUpdate, Skill, LustModeFlavor, ApiKeySource, NpcMindset, Ability, DestinyCompassMode, StatChanges, AiSettings } from '../types';
import * as storytellerService from '../services/GeminiStorytellerService';
import * as GameSaveService from '../services/GameSaveService';

/**
 * Converts an array of stat updates from the AI into the CharacterStats object format used by the game state.
 * @param updates - The array of stat update objects from the AI.
 * @returns A CharacterStats object.
 */
function convertStatUpdatesArrayToObject(updates: CharacterStatUpdate[]): CharacterStats {
    const statsObject: CharacterStats = {};
    if (!updates || !Array.isArray(updates)) {
        return statsObject;
    }
    for (const update of updates) {
        // The 'name' property from the update becomes the key.
        const { name, ...restOfStat } = update;
        if (name) {
            statsObject[name] = restOfStat;
        }
    }
    return statsObject;
}


function applyNpcUpdates(currentNpcs: NPC[], updates: NPCUpdate[]): NPC[] {
    let newNpcList = [...currentNpcs];

    updates.forEach(update => {
        const index = newNpcList.findIndex(npc => npc.id === update.id);

        switch (update.action) {
            case 'CREATE':
                if (index === -1 && update.payload) {
                    const { statsChanges, ...otherPayload } = update.payload;
                    const statsObject = convertStatUpdatesArrayToObject(statsChanges?.statsToUpdate || []);
                    
                    const newNpc: NPC = {
                        id: update.id,
                        name: otherPayload.name || "Nhân vật không tên",
                        gender: otherPayload.gender || "Chưa rõ",
                        personality: otherPayload.personality || "Chưa rõ",
                        relationship: otherPayload.relationship || "Chưa rõ",
                        status: otherPayload.status || "Chưa có thông tin.",
                        lastInteractionSummary: otherPayload.lastInteractionSummary || "Chưa có tương tác.",
                        stats: Object.keys(statsObject).length > 0 ? statsObject : undefined,
                        isProtected: otherPayload.isProtected || false,
                        sortOrder: newNpcList.length,
                    };

                    newNpcList.push(newNpc);
                }
                break;
            case 'UPDATE':
                 if (index !== -1 && update.payload) {
                    const existingNpc = newNpcList[index];
                    const { statsChanges, ...otherPayload } = update.payload;

                    const newNpcStats = { ...(existingNpc.stats || {}) };

                    if (statsChanges) {
                        // Handle deletions
                        (statsChanges.statsToDelete || []).forEach(statName => {
                            delete newNpcStats[statName];
                        });
                        // Handle updates/additions
                        (statsChanges.statsToUpdate || []).forEach(statUpdate => {
                            const { name, ...restOfStat } = statUpdate;
                            if (name) {
                                newNpcStats[name] = restOfStat;
                            }
                        });
                    }

                    const updatedNpc: NPC = {
                        ...existingNpc,
                        ...otherPayload,
                        stats: Object.keys(newNpcStats).length > 0 ? newNpcStats : undefined
                    };

                    // Data Integrity Check
                    if (!updatedNpc.personality) updatedNpc.personality = "Chưa rõ";
                    if (!updatedNpc.relationship) updatedNpc.relationship = "Chưa rõ";
                    if (!updatedNpc.status) updatedNpc.status = "Chưa có thông tin.";
                    if (!updatedNpc.lastInteractionSummary) updatedNpc.lastInteractionSummary = "Chưa có tương tác.";

                    newNpcList[index] = updatedNpc;
                }
                break;
            case 'DELETE':
                if (index !== -1) {
                    const npcToDelete = newNpcList[index];
                    if (npcToDelete.isProtected) {
                        break;
                    }
                    newNpcList.splice(index, 1);
                }
                break;
        }
    });
    
    // Apply duration countdown to all NPCs in the new list
    newNpcList = newNpcList.map(npc => {
        if (!npc.stats) return npc;
        const updatedStats = { ...npc.stats };
        let statsChanged = false;
        for (const statName in updatedStats) {
            const stat = updatedStats[statName];
            if (stat && typeof stat.duration === 'number') {
                stat.duration -= 1;
                statsChanged = true;
                if (stat.duration <= 0) {
                    delete updatedStats[statName];
                }
            }
        }
        return statsChanged ? { ...npc, stats: updatedStats } : npc;
    });


    return newNpcList;
}

const defaultAiSettings: AiSettings = {
    isLogicModeOn: true,
    lustModeFlavor: null,
    npcMindset: 'DEFAULT',
    isConscienceModeOn: false,
    isStrictInterpretationOn: false,
    destinyCompassMode: 'NORMAL',
};

type ActionContext = {
    type: 'initializeGame' | 'handlePlayerChoice' | 'manuallyAcquireSkill' | 'createPowerFromDescription';
    payload: any;
};

export function useGameEngine(
    initialData: WorldCreationState | GameState | null,
    settingsHook: ReturnType<typeof useSettings>
) {
    const [gameState, setGameState] = useState<GameState | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [lastTurnTokenCount, setLastTurnTokenCount] = useState(0);
    const [totalTokenCount, setTotalTokenCount] = useState(0);
    const [skillToLearn, setSkillToLearn] = useState<Skill | null>(null);
    const [npcToDelete, setNpcToDelete] = useState<NPC | null>(null);
    const [presentNpcIds, setPresentNpcIds] = useState<string[] | null>(null);
    const [recentlyUpdatedPlayerStats, setRecentlyUpdatedPlayerStats] = useState<Set<string>>(new Set());
    const [recentlyUpdatedNpcStats, setRecentlyUpdatedNpcStats] = useState<Map<string, Set<string>>>(new Map());
    
    const [skillToDelete, setSkillToDelete] = useState<Skill | null>(null);
    const [editingAbility, setEditingAbility] = useState<{ skillName: string; ability: Ability } | null>(null);
    const [lastFailedAction, setLastFailedAction] = useState<ActionContext | null>(null);

    const { settings, rotateApiKey } = settingsHook;
    
    const retryAttemptRef = useRef(0);
    const prevApiKeyIndexRef = useRef(settings.currentApiKeyIndex);

    const handleApiError = (e: any, context: ActionContext) => {
        console.error(`API Error during ${context.type} on attempt ${retryAttemptRef.current + 1}:`, e);
        
        const { settings } = settingsHook;
        const canRotate = settings.apiKeySource === ApiKeySource.CUSTOM;
        const validKeys = canRotate ? settings.customApiKeys.filter(k => k.trim() !== '') : [];
        const maxAttempts = canRotate && validKeys.length > 0 ? validKeys.length : 1;

        if (retryAttemptRef.current < maxAttempts - 1) {
            // We can still retry with another key.
            retryAttemptRef.current += 1;
            setLastFailedAction(context);
            rotateApiKey(); // This will trigger the useEffect for retry
        } else {
            // We have exhausted all keys or it's the default key that failed.
            const keyIndex = settings.currentApiKeyIndex;
            let errorMessage = `Khóa API (vị trí ${keyIndex + 1}) đã gặp lỗi hoặc hết hạn mức.\n\nChi tiết lỗi: ${e.message}`;
            if (canRotate && maxAttempts > 1) {
                errorMessage = `Tất cả ${maxAttempts} khóa API cung cấp đều đã gặp lỗi hoặc hết hạn mức. Vui lòng kiểm tra lại danh sách khóa.\n\nChi tiết lỗi cuối cùng: ${e.message}`;
            }
            
            setError(errorMessage);
            setIsLoading(false);
            setLastFailedAction(null); // Stop the retry loop
        }
    };

    const triggerRetry = useCallback(() => {
        if (!lastFailedAction) return;

        setError(null);
        setIsLoading(true);

        const { type, payload } = lastFailedAction;
        
        console.log(`Retrying action: ${type} (Attempt ${retryAttemptRef.current + 1})`);

        switch (type) {
            case 'initializeGame':
                initializeGame({ isRetry: true });
                break;
            case 'handlePlayerChoice':
                handlePlayerChoice(payload.choice, { isRetry: true });
                break;
            case 'createPowerFromDescription':
                createPowerFromDescription(payload.name, payload.description, { isRetry: true });
                break;
            case 'manuallyAcquireSkill':
                manuallyAcquireSkill(payload.statName, { isRetry: true });
                break;
        }
    }, [lastFailedAction, settingsHook.geminiService]);

    // Auto-retry when the key index changes due to rotation.
    useEffect(() => {
        if (settings.currentApiKeyIndex !== prevApiKeyIndexRef.current && lastFailedAction) {
            console.log("API key rotated, attempting auto-retry...");
            triggerRetry();
        }
        prevApiKeyIndexRef.current = settings.currentApiKeyIndex;
    }, [settings.currentApiKeyIndex, lastFailedAction, triggerRetry]);


    const initializeGame = useCallback(async (options = { isRetry: false }) => {
        if (!options.isRetry) {
            setLastFailedAction(null);
            retryAttemptRef.current = 0;
        }
        if (gameState && 'history' in gameState) return;
        if (!initialData) {
            setError("Không có dữ liệu để bắt đầu game.");
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        setError(null);
        setPresentNpcIds(null); 
        setRecentlyUpdatedPlayerStats(new Set());
        setRecentlyUpdatedNpcStats(new Map());
        
        if ('history' in initialData) {
            // Hydrate for backward compatibility
            if (!initialData.aiSettings) {
                initialData.aiSettings = { ...defaultAiSettings };
            }
             if (initialData.playerStats && Object.values(initialData.playerStats).some(s => s && typeof (s as any).value !== 'undefined')) {
                console.warn("Loading an old save format. Display might be incorrect.");
            }
            if (!initialData.plotChronicle) initialData.plotChronicle = '';
            if (!Array.isArray(initialData.playerSkills)) initialData.playerSkills = [];
            
            const isOldSave = initialData.npcs.some(npc => npc.sortOrder === undefined);
            if (isOldSave) {
                initialData.npcs.sort((a, b) => a.name.localeCompare(b.name));
                initialData.npcs = initialData.npcs.map((npc, index) => ({
                     ...npc,
                     isProtected: !!npc.isProtected,
                     sortOrder: index,
                }));
            } else {
                initialData.npcs = initialData.npcs.map(npc => ({ ...npc, isProtected: !!npc.isProtected }))
                                                  .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
            }
            if (!initialData.playerStatOrder || !Array.isArray(initialData.playerStatOrder)) {
                initialData.playerStatOrder = Object.keys(initialData.playerStats).sort((a, b) => a.localeCompare(b));
            }

            setGameState(initialData);
            const totalTokens = initialData.history.reduce((sum, turn) => sum + (turn.tokenCount || 0), 0);
            setTotalTokenCount(totalTokens);
            setLastTurnTokenCount(initialData.history[initialData.history.length - 1]?.tokenCount || 0);
            setIsLoading(false);
            return;
        }

        const worldState = initialData;
        const geminiService = settingsHook.geminiService;
        if (!geminiService) {
            setError("Dịch vụ Gemini chưa được khởi tạo. Vui lòng kiểm tra lại thiết lập.");
            setIsLoading(false);
            return;
        }
        try {
            const { initialTurn, initialPlayerStatChanges, initialNpcUpdates, initialPlayerSkills, plotChronicle, presentNpcIds: initialPresentNpcs } = await storytellerService.initializeStory(worldState, geminiService);
            const initialPlayerStats = convertStatUpdatesArrayToObject(initialPlayerStatChanges.statsToUpdate || []);
            const initialNpcs = applyNpcUpdates([], initialNpcUpdates);
            const initialPlayerStatOrder = Object.keys(initialPlayerStats).sort((a, b) => a.localeCompare(b));
            
            const newState: GameState = {
                history: [initialTurn],
                playerStats: initialPlayerStats,
                playerStatOrder: initialPlayerStatOrder,
                worldContext: worldState,
                npcs: initialNpcs,
                playerSkills: initialPlayerSkills,
                plotChronicle: plotChronicle,
                aiSettings: { ...defaultAiSettings },
            };
            setGameState(newState);
            GameSaveService.saveAutoSave(newState);
            setPresentNpcIds(initialPresentNpcs);
            const tokenCount = initialTurn.tokenCount || 0;
            setLastTurnTokenCount(tokenCount);
            setTotalTokenCount(tokenCount);
            setLastFailedAction(null);
            setIsLoading(false);
        } catch (e: any) {
            handleApiError(e, { type: 'initializeGame', payload: {} });
        }
    }, [initialData, settingsHook.geminiService, gameState]);

    useEffect(() => {
        if (initialData && 'history' in initialData) {
            initializeGame();
        } else {
            setIsLoading(false);
        }
    }, [initialData, initializeGame]);


    const handlePlayerChoice = useCallback(async (choice: string, options = { isRetry: false }) => {
        if (!options.isRetry) {
            setLastFailedAction(null);
            retryAttemptRef.current = 0;
        }
        
        const geminiService = settingsHook.geminiService;
        if (!gameState || !geminiService) return;
        
        setIsLoading(true);
        setError(null);

        const currentOrder = gameState.playerStatOrder || [];
        const { isLogicModeOn, lustModeFlavor, npcMindset, isConscienceModeOn, isStrictInterpretationOn, destinyCompassMode } = gameState.aiSettings;

        // --- Expired Status Sync Logic ---
        // Identify statuses that are about to expire in THIS turn to inform the AI.
        const expiredPlayerStatNames: string[] = [];
        if (gameState.playerStats) {
            for (const statName in gameState.playerStats) {
                const stat = gameState.playerStats[statName];
                // A duration of 1 means it will expire after this turn's countdown.
                if (stat?.duration === 1) { 
                    expiredPlayerStatNames.push(statName);
                }
            }
        }

        const expiredNpcStatNames = new Map<string, string[]>();
        if (gameState.npcs) {
            gameState.npcs.forEach(npc => {
                if (npc.stats) {
                    const expiredList: string[] = [];
                    for (const statName in npc.stats) {
                        const stat = npc.stats[statName];
                        if (stat?.duration === 1) {
                            expiredList.push(statName);
                        }
                    }
                    if (expiredList.length > 0) {
                        expiredNpcStatNames.set(npc.id, expiredList);
                    }
                }
            });
        }
        // --- End of Expired Status Sync Logic ---

        try {
            const npcsForAI = presentNpcIds
                ? gameState.npcs.filter(npc => presentNpcIds.includes(npc.id))
                : gameState.npcs;

            const stateForAI: GameState = { ...gameState, npcs: npcsForAI };
            
            const { newTurn, playerStatChanges, npcUpdates, newlyAcquiredSkill, newPlotChronicle, presentNpcIds: newPresentNpcIds } = await storytellerService.continueStory(
                stateForAI, choice, geminiService, isLogicModeOn, lustModeFlavor, npcMindset, 
                isConscienceModeOn, isStrictInterpretationOn, destinyCompassMode,
                expiredPlayerStatNames, expiredNpcStatNames // Pass the expired lists to AI
            );
            
            setLastFailedAction(null);

            // --- Apply Player Stat Changes ---
            const { statsToUpdate = [], statsToDelete = [] } = playerStatChanges || {};
            const newPlayerStats = { ...gameState.playerStats };

            statsToDelete.forEach(statName => {
                delete newPlayerStats[statName];
            });

            statsToUpdate.forEach(update => {
                const { name, ...rest } = update;
                if (name) newPlayerStats[name] = rest;
            });
            
            // --- Apply Duration Countdown for Player ---
            for (const statName in newPlayerStats) {
                const stat = newPlayerStats[statName];
                if (stat?.duration !== undefined && typeof stat.duration === 'number') {
                    stat.duration -= 1;
                    if (stat.duration <= 0) {
                        delete newPlayerStats[statName];
                    }
                }
            }
            
            setRecentlyUpdatedPlayerStats(new Set([...statsToUpdate.map(u => u.name), ...statsToDelete]));

            // --- Apply NPC Changes & Duration Countdown ---
            const updatedNpcs = applyNpcUpdates(gameState.npcs, npcUpdates);
            
            const npcChanges = new Map<string, Set<string>>();
            npcUpdates.forEach(update => {
                if ((update.action === 'CREATE' || update.action === 'UPDATE') && update.payload?.statsChanges) {
                    const updatedKeys = (update.payload.statsChanges.statsToUpdate || []).map(s => s.name);
                    const deletedKeys = update.payload.statsChanges.statsToDelete || [];
                    const allChangedKeys = new Set([...updatedKeys, ...deletedKeys]);
                    if (allChangedKeys.size > 0) {
                        npcChanges.set(update.id, allChangedKeys);
                    }
                }
            });
            setRecentlyUpdatedNpcStats(npcChanges);

            // --- Update Player Stat Order ---
            const statsToKeepInOrder = new Set(Object.keys(newPlayerStats));
            const filteredOrder = currentOrder.filter(key => statsToKeepInOrder.has(key));
            const newlyAddedKeys = Object.keys(newPlayerStats).filter(key => !filteredOrder.includes(key));
            const newPlayerStatOrder = [...filteredOrder, ...newlyAddedKeys];
            
            // --- Finalize New State ---
            const newState: GameState = {
                ...gameState,
                history: [...gameState.history, newTurn],
                playerStats: newPlayerStats,
                playerStatOrder: newPlayerStatOrder,
                npcs: updatedNpcs,
                plotChronicle: newPlotChronicle,
            };

            setGameState(newState);
            GameSaveService.saveAutoSave(newState);
            setPresentNpcIds(newPresentNpcIds);
            
            const tokenCount = newTurn.tokenCount || 0;
            setLastTurnTokenCount(tokenCount);
            setTotalTokenCount(prev => prev + tokenCount);
            if (newlyAcquiredSkill) setSkillToLearn(newlyAcquiredSkill);
            setIsLoading(false);

        } catch (e: any) {
            handleApiError(e, { type: 'handlePlayerChoice', payload: { choice } });
        }
    }, [gameState, settingsHook.geminiService, presentNpcIds]);
    
    const confirmLearnSkill = (skill: Skill) => {
        if (!gameState) return;
        setGameState(prevState => {
            if (!prevState) return null;
            
            return {
                ...prevState,
                playerSkills: prevState.playerSkills.some(s => s.name === skill.name) 
                    ? prevState.playerSkills 
                    : [...prevState.playerSkills, skill],
            };
        });
        setSkillToLearn(null);
    };
    
    const declineLearnSkill = (skill: Skill) => {
        setSkillToLearn(null);
    };

    const manuallyAcquireSkill = useCallback(async (statName: string, options = { isRetry: false }) => {
        if (!options.isRetry) {
            setLastFailedAction(null);
            retryAttemptRef.current = 0;
        }
        
        const geminiService = settingsHook.geminiService;
        if (!gameState || !geminiService) return;

        setIsLoading(true);
        setError(null);
        
        try {
            const generatedSkill = await storytellerService.generateSkillFromStat(
                statName,
                gameState.worldContext,
                geminiService
            );
            
            setSkillToLearn(generatedSkill);
            setLastFailedAction(null);
            setIsLoading(false);

        } catch (e: any) {
            handleApiError(e, { type: 'manuallyAcquireSkill', payload: { statName } });
        }
    }, [gameState, settingsHook.geminiService]);
    
    const createPowerFromDescription = useCallback(async (name: string, description: string, options = { isRetry: false }) => {
        if (!options.isRetry) {
            setLastFailedAction(null);
            retryAttemptRef.current = 0;
        }
        
        const geminiService = settingsHook.geminiService;
        if (!gameState || !geminiService) return;

        setIsLoading(true);
        setError(null);
        
        try {
            const generatedSkill = await storytellerService.generateSkillFromUserInput(
                name,
                description,
                gameState.worldContext,
                geminiService
            );
            
            setSkillToLearn(generatedSkill);
            setLastFailedAction(null);
            setIsLoading(false);
        } catch (e: any) {
            handleApiError(e, { type: 'createPowerFromDescription', payload: { name, description } });
        }
    }, [gameState, settingsHook.geminiService]);

    const triggerSaveToFile = () => {
        if (gameState) {
            GameSaveService.saveToFile(gameState);
        }
    };

    const toggleNpcProtection = (npcId: string) => {
        setGameState(prevState => {
            if (!prevState) return null;

            const newNpcs = prevState.npcs.map(npc => {
                if (npc.id === npcId) {
                    return { ...npc, isProtected: !npc.isProtected };
                }
                return npc;
            });

            return { ...prevState, npcs: newNpcs };
        });
    };

    const reorderNpc = useCallback((npcId: string, direction: 'up' | 'down') => {
        setGameState(prevState => {
            if (!prevState) return null;

            const npcs = [...prevState.npcs];
            const index = npcs.findIndex(n => n.id === npcId);

            if (index === -1) return prevState;

            if (direction === 'up' && index > 0) {
                [npcs[index], npcs[index - 1]] = [npcs[index - 1], npcs[index]];
            } else if (direction === 'down' && index < npcs.length - 1) {
                [npcs[index], npcs[index + 1]] = [npcs[index + 1], npcs[index]];
            } else {
                return prevState;
            }

            const updatedNpcsWithSortOrder = npcs.map((npc, i) => ({
                ...npc,
                sortOrder: i
            }));
            
            return { ...prevState, npcs: updatedNpcsWithSortOrder };
        });
    }, []);
    
    const requestNpcDeletion = (npcId: string) => {
        const npc = gameState?.npcs.find(n => n.id === npcId);
        if (npc) {
            setNpcToDelete(npc);
        }
    };

    const cancelNpcDeletion = () => {
        setNpcToDelete(null);
    };

    const confirmNpcDeletion = () => {
        if (!gameState || !npcToDelete) return;
        
        setGameState(prevState => {
            if (!prevState) return null;
            const newNpcs = prevState.npcs.filter(npc => npc.id !== npcToDelete.id);
            return { ...prevState, npcs: newNpcs };
        });

        setNpcToDelete(null);
    };
    
    const requestSkillDeletion = (skill: Skill) => {
        setSkillToDelete(skill);
    };

    const cancelSkillDeletion = () => {
        setSkillToDelete(null);
    };

    const confirmSkillDeletion = () => {
        if (!gameState || !skillToDelete) return;

        setGameState(prevState => {
            if (!prevState) return null;
            const newSkills = prevState.playerSkills.filter(skill => skill.name !== skillToDelete.name);
            return { ...prevState, playerSkills: newSkills };
        });

        setSkillToDelete(null);
    };
    
    const requestAbilityEdit = (skillName: string, ability: Ability) => {
        setEditingAbility({ skillName, ability });
    };

    const cancelAbilityEdit = () => {
        setEditingAbility(null);
    };

    const confirmAbilityEdit = (originalAbilityName: string, updatedData: { name: string, description: string }) => {
        if (!gameState || !editingAbility) return;

        setGameState(prevState => {
            if (!prevState) return null;

            const newSkills = prevState.playerSkills.map(skill => {
                if (skill.name === editingAbility.skillName) {
                    const newAbilities = skill.abilities.map(ability => {
                        if (ability.name === originalAbilityName) {
                            return { ...ability, name: updatedData.name, description: updatedData.description };
                        }
                        return ability;
                    });
                    return { ...skill, abilities: newAbilities };
                }
                return skill;
            });

            return { ...prevState, playerSkills: newSkills };
        });
        setEditingAbility(null);
    };

    const handleUpdateStat = useCallback((
        ownerType: 'player' | 'npc',
        ownerId: string | undefined,
        oldStatName: string,
        newStatData: CharacterStat & { name: string }
    ) => {
        setGameState(prevState => {
            if (!prevState) return null;
            let newState = { ...prevState };

            if (ownerType === 'player') {
                const newPlayerStats = { ...newState.playerStats };
                
                if (oldStatName !== newStatData.name) {
                    delete newPlayerStats[oldStatName];
                }
                const { name, ...rest } = newStatData;
                newPlayerStats[name] = rest;
                
                const newOrder = [...(newState.playerStatOrder || [])];
                const oldIndex = newOrder.indexOf(oldStatName);
                if (oldIndex !== -1) {
                    newOrder.splice(oldIndex, 1, newStatData.name);
                } else {
                    newOrder.push(newStatData.name);
                }

                newState = { ...newState, playerStats: newPlayerStats, playerStatOrder: newOrder };

            } else if (ownerType === 'npc' && ownerId) {
                const newNpcs = newState.npcs.map(npc => {
                    if (npc.id === ownerId) {
                        const newNpcStats = { ...(npc.stats || {}) };
                        if (oldStatName !== newStatData.name) {
                            delete newNpcStats[oldStatName];
                        }
                        const { name, ...rest } = newStatData;
                        newNpcStats[name] = rest;
                        return { ...npc, stats: newNpcStats };
                    }
                    return npc;
                });
                newState = { ...newState, npcs: newNpcs };
            }
            
            return newState;
        });
    }, []);

    const handleDeleteStat = useCallback((
        ownerType: 'player' | 'npc',
        ownerId: string | undefined,
        statName: string
    ) => {
        setGameState(prevState => {
            if (!prevState) return null;
            let newState = { ...prevState };

            if (ownerType === 'player') {
                const newPlayerStats = { ...newState.playerStats };
                delete newPlayerStats[statName];

                const newOrder = (newState.playerStatOrder || []).filter(name => name !== statName);
                newState = { ...newState, playerStats: newPlayerStats, playerStatOrder: newOrder };

            } else if (ownerType === 'npc' && ownerId) {
                const newNpcs = newState.npcs.map(npc => {
                    if (npc.id === ownerId) {
                        if (!npc.stats) return npc;
                        const newNpcStats = { ...npc.stats };
                        delete newNpcStats[statName];
                        return { ...npc, stats: newNpcStats };
                    }
                    return npc;
                });
                newState = { ...newState, npcs: newNpcs };
            }

            return newState;
        });
    }, []);

    const handleCreateStat = useCallback((newStatData: CharacterStat & { name: string }) => {
        setGameState(prevState => {
            if (!prevState) return null;

            const { name, ...rest } = newStatData;

            const newPlayerStats = {
                ...prevState.playerStats,
                [name]: rest,
            };

            const newPlayerStatOrder = [...(prevState.playerStatOrder || []), name];

            return {
                ...prevState,
                playerStats: newPlayerStats,
                playerStatOrder: newPlayerStatOrder,
            };
        });
    }, []);

    const updateAiSettings = useCallback((newSettings: Partial<AiSettings>) => {
        setGameState(prevState => {
            if (!prevState) return null;
            
            const updatedSettings = {
                ...prevState.aiSettings,
                ...newSettings,
            };

            // Logic dependency: If Lust Mode is turned on, Strict Interpretation must be turned off.
            if (newSettings.lustModeFlavor !== undefined && newSettings.lustModeFlavor !== null) {
                updatedSettings.isStrictInterpretationOn = false;
            }
            
            return {
                ...prevState,
                aiSettings: updatedSettings,
            };
        });
    }, []);

    return { gameState, isLoading, error, handlePlayerChoice, initializeGame, lastTurnTokenCount, totalTokenCount, triggerSaveToFile, skillToLearn, confirmLearnSkill, declineLearnSkill, manuallyAcquireSkill, createPowerFromDescription, toggleNpcProtection, reorderNpc, npcToDelete, requestNpcDeletion, confirmNpcDeletion, cancelNpcDeletion, skillToDelete, requestSkillDeletion, confirmSkillDeletion, cancelSkillDeletion, editingAbility, requestAbilityEdit, confirmAbilityEdit, cancelAbilityEdit, recentlyUpdatedPlayerStats, recentlyUpdatedNpcStats, triggerRetry, canRetry: !!lastFailedAction, handleUpdateStat, handleDeleteStat, handleCreateStat, updateAiSettings };
}