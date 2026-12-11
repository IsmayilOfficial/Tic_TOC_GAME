import React, { useState } from 'react';

interface ResetButtonProps {
  onReset: () => void;
}

export const ResetButton: React.FC<ResetButtonProps> = ({ onReset }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="icon-btn"
        title="reset"
        aria-label="Reset Game"
        onClick={() => setIsOpen(true)}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="#FFFFFF"
          aria-hidden="true"
        >
          <path d="M12 6v3l4-4-4-4v3c-4.42 0-8 3.58-8 8 0 1.57.46 3.03 1.24 4.26L6.7 14.8c-.45-.83-.7-1.79-.7-2.8 0-3.31 2.69-6 6-6zm6.76 1.74L17.3 9.2c.44.84.7 1.79.7 2.8 0 3.31-2.69 6-6 6v-3l-4 4 4 4v-3c4.42 0 8-3.58 8-8 0-1.57-.46-3.03-1.24-4.26z" />
        </svg>
      </button>

      {isOpen && (
        <div
          className="dialog-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          onClick={() => setIsOpen(false)}
        >
          <div className="dialog-card" onClick={(e) => e.stopPropagation()}>
            <h2 id="reset-dialog-title" className="dialog-title">
              Reset Game
            </h2>
            <p className="dialog-content">Are you sure?</p>
            <div className="dialog-actions">
              <button
                type="button"
                className="dialog-btn"
                onClick={() => setIsOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="dialog-btn"
                onClick={() => {
                  setIsOpen(false);
                  onReset();
                }}
              >
                Ok
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
