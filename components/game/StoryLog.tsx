import React, { useRef, useEffect } from 'react';
import { GameTurn } from '../../types';

interface StoryLogProps {
    history: GameTurn[];
}

const StoryLog: React.FC<StoryLogProps> = ({ history }) => {
    const endOfLogRef = useRef<HTMLDivElement>(null);

    // Only display the last 10 turns for performance.
    const displayedHistory = history.slice(-10);
    const isTruncated = history.length > 10;

    useEffect(() => {
        endOfLogRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [history]);

    const renderTextRecursive = (text: string): React.ReactNode => {
        const parts = text.split(/(\[HN\].*?\[\/HN\])/g);
        return parts.map((part, index) => {
            if (part.startsWith('[HN]') && part.endsWith('[/HN]')) {
                return (
                    <span key={index} className="highlighted-name">
                        {part.substring(4, part.length - 5)}
                    </span>
                );
            }
            return part;
        });
    };

    const renderHighlightedText = (text: string) => {
        const parts = text.split(/(\[DT\].*?\[\/DT\])/g);
        return parts.map((part, index) => {
            if (part.startsWith('[DT]') && part.endsWith('[/DT]')) {
                const content = part.substring(4, part.length - 5);
                return (
                    <span key={index} className="dialogue-text">
                        {renderTextRecursive(content)}
                    </span>
                );
            }
            // For parts outside [DT], still check for [HN]
            return renderTextRecursive(part);
        });
    };

    return (
        <div>
             <div className="max-w-none">
                {isTruncated && (
                    <div className="text-center text-sm text-[#a08cb6] py-4 italic border-b-2 border-[#3a2d47]/50 mb-6">
                        <p>Lược sử cũ hơn đã được ẩn đi để đảm bảo hiệu suất.</p>
                        <p>Toàn bộ câu chuyện vẫn được lưu lại.</p>
                    </div>
                )}
                {displayedHistory.map((turn, index) => (
                    <div key={index} className="mb-6 animate-fade-in">
                       {turn.playerAction && (
                           <div className="mb-4 italic text-[#a08cb6] p-3 bg-black/20 rounded-lg border border-[#3a2d47]/50 text-base">
                               <span className="font-semibold text-[#c5b5dd]">Hành động của bạn:</span> {turn.playerAction}
                           </div>
                       )}
                       {turn.storyText.split('\n').filter(p => p.trim() !== '').map((paragraph, pIndex) => (
                           <p key={pIndex} className="text-lg leading-loose mb-4 text-[#e8dff5]">{renderHighlightedText(paragraph)}</p>
                       ))}
                       {index < displayedHistory.length - 1 && <hr className="my-6 border-t-2 border-[#3a2d47]/50" />}
                    </div>
                ))}
            </div>
            <div ref={endOfLogRef} />
             <style>{`
                @keyframes fade-in {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in {
                    animation: fade-in 0.5s ease-out forwards;
                }
                .highlighted-name {
                    color: #ffbf00; /* Amber */
                    font-weight: 700;
                    text-shadow: 0 0 6px rgba(255, 191, 0, 0.6);
                }
                .dialogue-text {
                    color: #65d393; /* A pleasant green */
                    font-style: italic;
                    text-shadow: 0 0 5px rgba(101, 211, 147, 0.4);
                }
             `}</style>
        </div>
    );
};

export default StoryLog;
