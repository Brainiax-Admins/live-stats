import "./GameOnFlip.css";
import { LightningLeft, LightningRight } from "./Icons";

export default function GameOnFlip({ active }) {
  if (!active) return null;

  return (
    <div className="game-on-flip" role="status" aria-live="polite">
      <div className="game-on-flip-burst" aria-hidden="true" />
      <div className="game-on-flip-scene">
        <div className="game-on-flip-card">
          <div className="game-on-flip-face game-on-flip-front">
            <p className="game-on-flip-kicker">Next pair coming up</p>
            <div className="game-on-flip-title-row">
              <span className="game-on-flip-bolt">
                <LightningLeft />
              </span>
              <h2>
                <span>Game</span>
                <em>ON</em>
                <span className="hai">hai</span>
              </h2>
              <span className="game-on-flip-bolt">
                <LightningRight />
              </span>
            </div>
          </div>
          <div className="game-on-flip-face game-on-flip-back">
            <span className="game-on-flip-bolt">
              <LightningLeft />
            </span>
            <h2>
              <span>Game</span>
              <em>ON</em>
              <span className="hai">hai</span>
            </h2>
            <span className="game-on-flip-bolt">
              <LightningRight />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
