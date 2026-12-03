import { useEffect, useState } from 'preact/hooks';
import {
  CatAccessoryId,
  CatAvatarConfig,
  CatBreedId,
  GameMode,
  PlayerSlot,
} from '../types/arcade';
import {
  CAT_ACCESSORIES,
  CAT_BREEDS,
  CatAvatarSvg,
} from './CatAvatarSvg';
import {
  AccessoryBadgeIcon,
  CheckCircleIcon,
  CloseIcon,
  CrownIcon,
  DiceFaceSvg,
  DoodleClashIcon,
  BilliardsBallIcon,
  PawPalsIcon,
  LightbulbIcon,
  PawIcon,
  PowerupIllustrationSvg,
  SnakeLadderIcon,
  SoundIcon,
  SparkleIcon,
  UnoCardsIcon,
} from './ArcadeIcons';
import { SnakesMaxTile } from '../engines/snakesEngine';
import {
  getMasterVolume,
  playTapPop,
  setMasterVolume,
} from '../services/soundEffects';

interface CatCustomizerModalProps {
  isOpen: boolean;
  isInGame: boolean;
  mySlot: PlayerSlot;
  currentMode: GameMode;
  snakesMaxTile: SnakesMaxTile;
  currentAvatar: CatAvatarConfig;
  muted: boolean;
  timerEnabled?: boolean;
  timerDurationSec?: number;
  onToggleMute: () => void;
  onToggleTimer?: () => void;
  onChangeTimerDuration?: (sec: number) => void;
  onHostSwitchGame: (
    mode: GameMode,
    snakesMaxTile?: SnakesMaxTile,
    forceNewMatch?: boolean,
    saveCurrentProgress?: boolean
  ) => void;
  onHostResetMatch: () => void;
  onOpenTutorial: () => void;
  onExitToMenu: (saveProgress?: boolean) => void;
  onLeaveJoinedRoom: () => void;
  isPartnerInRoom?: boolean;
  partnerName?: string;
  onHostKickPlayer?: () => void;
  onSave: (newAvatar: CatAvatarConfig) => void;
  onClose: () => void;
  hasSavedDama?: boolean;
  hasSavedSnakes?: boolean;
  hasSavedUno?: boolean;
  hasSavedDoodle?: boolean;
  hasSavedBilliards?: boolean;
  hasSavedPawPals?: boolean;
  /** 1-phone (pass & play) mode — Paw Pals is unavailable there */
  passAndPlay?: boolean;
  savedSnakesMaxTile?: SnakesMaxTile;
}

type SettingsTabId = 'profile' | 'match' | 'rules';

function RulesAccordion({
  themeClass,
  icon,
  title,
  subtitle,
  isOpen,
  onToggle,
  children,
}: {
  themeClass: string;
  icon: any;
  title: string;
  subtitle: string;
  isOpen: boolean;
  onToggle: () => void;
  children: any;
}) {
  return (
    <div className={`rules-section-box ${themeClass} ${isOpen ? 'expanded' : 'collapsed'}`}>
      <button
        type="button"
        className="rules-section-banner rules-accordion-trigger"
        aria-expanded={isOpen}
        onClick={() => {
          playTapPop();
          onToggle();
        }}
      >
        {icon}
        <div className="rules-banner-text">
          <h3 className="rules-section-title">{title}</h3>
          <span className="rules-section-sub">{subtitle}</span>
        </div>
        <span className={`rules-chevron ${isOpen ? 'open' : ''}`} aria-hidden="true">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </button>
      {isOpen && <div className="rules-items-list anim-rules-expand">{children}</div>}
    </div>
  );
}

function RuleRow({
  color,
  icon,
  title,
  desc,
}: {
  color: string;
  icon: any;
  title: string;
  desc: string;
}) {
  return (
    <div className="rule-item-row">
      <span className={`rule-icon-badge ${color}`}>{icon}</span>
      <div className="rule-item-text">
        <strong>{title}</strong>
        <p>{desc}</p>
      </div>
    </div>
  );
}

const POWERUP_CHIPS = [
  ['double_dice', 'Twin Paw 2x Dice', '(Roll 2 Dice for 2 Turns)'],
  ['boost', 'Catnip Zoomies', '(Leap +4 & Activate Traps)'],
  ['shield_gain', 'Bubble Shield', '(Blocks 1 Snake Bite)'],
  ['extra_roll', 'Lucky Paw', '(Instant Extra Roll)'],
  ['swap', 'Switcheroo', '(Fair Swap When Trailing)'],
] as const;

export function CatCustomizerModal({
  isOpen,
  isInGame,
  mySlot,
  currentMode,
  snakesMaxTile,
  currentAvatar,
  muted,
  timerEnabled = false,
  timerDurationSec = 20,
  onToggleMute,
  onToggleTimer,
  onChangeTimerDuration,
  onHostSwitchGame,
  onHostResetMatch,
  onExitToMenu,
  onLeaveJoinedRoom,
  isPartnerInRoom = false,
  partnerName,
  onHostKickPlayer,
  onSave,
  onClose,
  hasSavedDama = false,
  hasSavedSnakes = false,
  hasSavedUno = false,
  hasSavedDoodle = false,
  hasSavedBilliards = false,
  hasSavedPawPals = false,
  passAndPlay = false,
  savedSnakesMaxTile = 100,
}: CatCustomizerModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTabId>('profile');
  const [draftName, setDraftName] = useState(currentAvatar.name);
  const [draftBreed, setDraftBreed] = useState<CatBreedId>(currentAvatar.breed);
  const [draftAccessory, setDraftAccessory] = useState<CatAccessoryId>(
    currentAvatar.accessory
  );
  const [showAbout, setShowAbout] = useState(false);
  const [volume, setVolume] = useState<number>(() => getMasterVolume());
  const [expandedRules, setExpandedRules] = useState<Partial<Record<GameMode, boolean>>>({});
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [switchConfirmTarget, setSwitchConfirmTarget] = useState<{
    mode: GameMode;
    maxTile?: SnakesMaxTile;
    label: string;
    hasSaved: boolean;
    step: 'save_choice' | 'resume_choice';
    saveCurrentProgress: boolean;
  } | null>(null);

  const handleVolumeChange = (newVal: number) => {
    setMasterVolume(newVal);
    setVolume(newVal);
    playTapPop();
  };

  const hasSavedTargetMode = (mode: GameMode, tiles?: SnakesMaxTile) => {
    if (mode === 'dama') return Boolean(hasSavedDama);
    if (mode === 'uno') return !passAndPlay && Boolean(hasSavedUno);
    if (mode === 'doodle') return Boolean(hasSavedDoodle);
    if (mode === 'billiards') return Boolean(hasSavedBilliards);
    if (mode === 'pawpals') return !passAndPlay && Boolean(hasSavedPawPals);
    const tileMatch = (savedSnakesMaxTile ?? 100) === (tiles ?? 100);
    return Boolean(hasSavedSnakes && tileMatch);
  };

  const getModeLabel = (mode: GameMode, tiles?: SnakesMaxTile) =>
    mode === 'dama'
      ? 'Cat Dama'
      : mode === 'uno'
      ? 'Cat Uno'
      : mode === 'doodle'
      ? 'Doodle Clash'
      : mode === 'billiards'
      ? 'Cat Billiards'
      : mode === 'pawpals'
      ? 'Paw Pals'
      : `Snakes & Ladders (${tiles ?? 100})`;

  const handleRequestSwitchGame = (
    mode: GameMode,
    targetMaxTile?: SnakesMaxTile,
    label = getModeLabel(mode, targetMaxTile)
  ) => {
    if ((mode === 'pawpals' || mode === 'uno') && passAndPlay) return;
    playTapPop();
    if (
      currentMode === mode &&
      (mode !== 'snakes' || snakesMaxTile === (targetMaxTile ?? 100))
    ) {
      return;
    }
    const hasSaved = hasSavedTargetMode(mode, targetMaxTile);
    setSwitchConfirmTarget({
      mode,
      maxTile: targetMaxTile,
      label,
      hasSaved,
      step: 'save_choice',
      saveCurrentProgress: true,
    });
  };

  useEffect(() => {
    if (isOpen) {
      setDraftName(currentAvatar.name);
      setDraftBreed(currentAvatar.breed);
      setDraftAccessory(currentAvatar.accessory);
      setShowAbout(false);
      setExpandedRules({});
      setExitConfirmOpen(false);
      setSwitchConfirmTarget(null);
    }
  }, [isOpen, currentAvatar]);

  if (!isOpen) return null;

  const isHost = mySlot === 'p1';
  const currentBreedLabel =
    CAT_BREEDS.find((b) => b.id === draftBreed)?.label ?? 'Strawberry';

  const handleSave = (e: Event) => {
    e.preventDefault();
    const cleanName =
      draftName.trim().slice(0, 14) ||
      (mySlot === 'p1' ? 'Lovey 1' : 'Lovey 2');
    onSave({
      name: cleanName,
      breed: draftBreed,
      accessory: draftAccessory,
    });
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Settings and Cat Profile"
    >
      <form className="cozy-settings-modal" onSubmit={handleSave}>
        {/* Top Close Button + Clean Segmented Tab Switcher (Profile | Match | Rules) */}
        <div className="cozy-modal-top">
          <div className="cozy-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'profile'}
              className={`cozy-tab ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              My Cat
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'match'}
              className={`cozy-tab ${activeTab === 'match' ? 'active' : ''}`}
              onClick={() => setActiveTab('match')}
            >
              Match
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'rules'}
              className={`cozy-tab ${activeTab === 'rules' ? 'active' : ''}`}
              onClick={() => setActiveTab('rules')}
            >
              Rules
            </button>
          </div>

          <button
            type="button"
            className="cozy-close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        {/* Scrollable Tab Body (Zero Horizontal Overflow) */}
        <div className="cozy-modal-body">
          {activeTab === 'profile' && (
            <div className="cozy-tab-pane">
              {/* Large Live Cat Preview Star Stage */}
              <div className="cat-hero-preview">
                <div className="cat-hero-avatar-ring">
                  <CatAvatarSvg
                    breed={draftBreed}
                    accessory={draftAccessory}
                    size={68}
                    animateIdle
                  />
                </div>
                <div className="cat-hero-info">
                  <input
                    type="text"
                    className="cat-hero-name-input"
                    value={draftName}
                    maxLength={14}
                    onInput={(e) =>
                      setDraftName((e.currentTarget as HTMLInputElement).value)
                    }
                    placeholder="Your default cat name..."
                    aria-label="Cat Nickname"
                  />
                  <span className="cat-hero-sub">
                    {currentBreedLabel} • Saved on this device
                  </span>
                </div>
              </div>

              {/* Cat Breed Picker */}
              <div className="cozy-section">
                <span className="cozy-label">Cat Breed</span>
                <div className="cozy-breed-grid">
                  {CAT_BREEDS.map((b) => {
                    const isSelected = draftBreed === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        className={`cozy-breed-tile ${
                          isSelected ? 'selected' : ''
                        }`}
                        onClick={() => setDraftBreed(b.id)}
                      >
                        {isSelected && (
                          <span className="tile-check-badge" aria-hidden="true">
                            <CheckCircleIcon size={12} />
                          </span>
                        )}
                        <CatAvatarSvg
                          breed={b.id}
                          accessory={isSelected ? draftAccessory : 'none'}
                          size={36}
                          animateIdle={false}
                        />
                        <span className="cozy-breed-name">{b.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Outfit / Accessory Picker */}
              <div className="cozy-section">
                <span className="cozy-label">Outfit &amp; Accessory</span>
                <div className="cozy-acc-row">
                  {CAT_ACCESSORIES.map((acc) => {
                    const isSelected = draftAccessory === acc.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        className={`cozy-acc-tile ${
                          isSelected ? 'selected' : ''
                        }`}
                        onClick={() => setDraftAccessory(acc.id)}
                        title={acc.label}
                        aria-label={acc.label}
                      >
                        <AccessoryBadgeIcon accessory={acc.id} size={22} />
                        <span className="cozy-acc-label">{acc.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'match' && (
            <div className="cozy-tab-pane">
              {/* Role & Device Status */}
              <div className="cozy-section">
                <span className="cozy-label">Current Role</span>
                <div className="match-role-status-card">
                  <CatAvatarSvg
                    breed={draftBreed}
                    accessory={draftAccessory}
                    size={38}
                    animateIdle={false}
                  />
                  <div className="match-role-meta">
                    <span className="match-role-badge">
                      {isHost ? 'Host' : 'Invited'}
                    </span>
                    <span className="match-role-desc">
                      {isHost
                        ? 'You control game selection & board resets'
                        : 'Joined partner room • Host controls game mode'}
                    </span>
                  </div>
                </div>
                {isInGame && (
                  <div className="match-role-actions-row">
                    {isHost && (
                      <button
                        type="button"
                        className="match-role-action-btn sticker-press"
                        onClick={() => {
                          playTapPop();
                          onHostResetMatch();
                          onClose();
                        }}
                      >
                        Reset Board
                      </button>
                    )}
                    <button
                      type="button"
                      className="match-role-action-btn danger sticker-press"
                      onClick={() => {
                        playTapPop();
                        setExitConfirmOpen(true);
                      }}
                    >
                      Exit to Homescreen
                    </button>
                  </div>
                )}
              </div>

              {/* Preferences (Sound + Volume Slider) */}
              <div className="cozy-section">
                <span className="cozy-label">Preferences</span>
                <div className="cozy-chip-row">
                  <button
                    type="button"
                    className="cozy-chip"
                    onClick={onToggleMute}
                  >
                    <SoundIcon muted={muted} size={16} />
                    <span>Sound {muted ? 'Off' : 'On'}</span>
                  </button>
                </div>

                {!muted && (
                  <div className="cozy-volume-control" style={{ marginTop: '10px' }}>
                    <div className="cozy-row-between" style={{ marginBottom: '4px' }}>
                      <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#4a2828' }}>
                        Sound Volume:
                      </span>
                      <strong style={{ fontSize: '0.86rem', color: '#ff5c8a', fontWeight: 800 }}>
                        {Math.round(volume * 100)}%
                      </strong>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={Math.round(volume * 100)}
                      onInput={(e) =>
                        handleVolumeChange(
                          parseInt((e.target as HTMLInputElement).value, 10) / 100
                        )
                      }
                      className="cozy-volume-slider"
                      aria-label="Sound volume slider"
                    />
                  </div>
                )}
              </div>

              {/* Turn Timer Section: ONLY visible on Dama and Snakes during active game play */}
              {isInGame && (currentMode === 'dama' || currentMode === 'snakes') && isHost && (
                <div className="cozy-section">
                  <div className="cozy-row-between">
                    <div>
                      <span className="cozy-label">Turn Timer</span>
                      <p className="cozy-subtle-note">
                        Auto-moves randomly if time runs out
                      </p>
                    </div>
                    <button
                      type="button"
                      className="cozy-chip"
                      onClick={onToggleTimer}
                      aria-label="Toggle Turn Timer"
                    >
                      <span
                        className={`chip-dot ${timerEnabled ? 'on' : 'off'}`}
                        aria-hidden="true"
                      />
                      <span>{timerEnabled ? 'ON' : 'OFF'}</span>
                    </button>
                  </div>

                  {timerEnabled && (
                    <div style={{ marginTop: '8px' }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            color: '#4a2828',
                          }}
                        >
                          Duration per Turn:
                        </span>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <button
                            type="button"
                            className="cozy-step-btn"
                            onClick={() =>
                              onChangeTimerDuration?.(
                                Math.max(10, timerDurationSec - 5)
                              )
                            }
                            disabled={timerDurationSec <= 10}
                            aria-label="Decrease timer duration"
                          >
                            -
                          </button>
                          <span
                            style={{
                              fontWeight: 800,
                              minWidth: '38px',
                              textAlign: 'center',
                              color: '#ff5c8a',
                              fontSize: '0.92rem',
                            }}
                          >
                            {timerDurationSec}s
                          </span>
                          <button
                            type="button"
                            className="cozy-step-btn"
                            onClick={() =>
                              onChangeTimerDuration?.(
                                Math.min(60, timerDurationSec + 5)
                              )
                            }
                            disabled={timerDurationSec >= 60}
                            aria-label="Increase timer duration"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          gap: '6px',
                          marginTop: '6px',
                        }}
                      >
                        {[15, 20, 30, 45].map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            className={`cozy-timer-chip ${
                              timerDurationSec === sec ? 'active' : ''
                            }`}
                            onClick={() => onChangeTimerDuration?.(sec)}
                          >
                            {sec}s
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Kick Partner button if connected */}
              {isHost && isPartnerInRoom && onHostKickPlayer && (
                <div className="cozy-section" style={{ paddingTop: '2px' }}>
                  <button
                    type="button"
                    className="tertiary-text-btn danger"
                    onClick={() => {
                      onClose();
                      onHostKickPlayer();
                    }}
                  >
                    Kick {partnerName || 'Partner'} from Room
                  </button>
                </div>
              )}

              {/* Game Mode Selector (Host Only & ONLY when in active game) */}
              {isHost && isInGame && (
                <div className="cozy-section">
                  <span className="cozy-label">Switch Game Mode</span>
                  <div className="game-picker-modal-grid" style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {/* Top Grid: Dama, Uno, Doodle, Billiards */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '6px' }}>
                      <button
                        type="button"
                        className={`match-mode-card ${
                          currentMode === 'dama' ? 'active' : ''
                        }`}
                        onClick={() => handleRequestSwitchGame('dama', snakesMaxTile, 'Cat Dama')}
                      >
                        <CrownIcon size={20} />
                        <span>Cat Dama</span>
                      </button>
                      <button
                        type="button"
                        className={`match-mode-card ${
                          currentMode === 'uno' ? 'active' : ''
                        }`}
                        style={{ opacity: passAndPlay ? 0.45 : 1 }}
                        disabled={passAndPlay}
                        title={passAndPlay ? 'Cat Uno needs 2 phones' : undefined}
                        onClick={() => handleRequestSwitchGame('uno', undefined, 'Cat Uno')}
                      >
                        <UnoCardsIcon size={20} />
                        <span>{passAndPlay ? 'Cat Uno (2 phones only)' : 'Cat Uno'}</span>
                      </button>
                      <button
                        type="button"
                        className={`match-mode-card ${
                          currentMode === 'doodle' ? 'active' : ''
                        }`}
                        onClick={() => handleRequestSwitchGame('doodle', undefined, 'Doodle Clash')}
                      >
                        <DoodleClashIcon size={20} />
                        <span>Doodle</span>
                      </button>
                      <button
                        type="button"
                        className={`match-mode-card ${
                          currentMode === 'billiards' ? 'active' : ''
                        }`}
                        onClick={() => handleRequestSwitchGame('billiards', undefined, 'Cat Billiards')}
                      >
                        <BilliardsBallIcon size={20} />
                        <span>Billiards</span>
                      </button>
                      <button
                        type="button"
                        className={`match-mode-card ${
                          currentMode === 'pawpals' ? 'active' : ''
                        }`}
                        style={{ gridColumn: '1 / -1', opacity: passAndPlay ? 0.45 : 1 }}
                        disabled={passAndPlay}
                        title={passAndPlay ? 'Paw Pals needs 2 phones' : undefined}
                        onClick={() => handleRequestSwitchGame('pawpals', undefined, 'Paw Pals')}
                      >
                        <PawPalsIcon size={20} />
                        <span>{passAndPlay ? 'Paw Pals (2 phones only)' : 'Paw Pals'}</span>
                      </button>
                    </div>

                    {/* Bottom Row: Snakes & Ladders with 100/150 Pills */}
                    <div
                      className={`match-mode-card snakes-settings-card ${
                        currentMode === 'snakes' ? 'active' : ''
                      }`}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '10px 8px',
                      }}
                    >
                      <div
                        style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
                        onClick={() => handleRequestSwitchGame('snakes', snakesMaxTile, `Snakes & Ladders (${snakesMaxTile})`)}
                      >
                        <SnakeLadderIcon size={22} />
                        <span style={{ fontWeight: 800 }}>Snakes &amp; Ladders</span>
                      </div>
                      <div className="snakes-mode-pills" style={{ width: '100%', maxWidth: '220px' }}>
                        <button
                          type="button"
                          className={`snakes-size-pill ${
                            currentMode === 'snakes' && snakesMaxTile === 100 ? 'active' : ''
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRequestSwitchGame('snakes', 100, 'Snakes & Ladders (100 Tiles)');
                          }}
                        >
                          100 Tiles
                        </button>
                        <button
                          type="button"
                          className={`snakes-size-pill ${
                            currentMode === 'snakes' && snakesMaxTile === 150 ? 'active' : ''
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRequestSwitchGame('snakes', 150, 'Snakes & Ladders (150 Tiles)');
                          }}
                        >
                          150 Tiles
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Invited Player in-game status & Leave Room (ONLY when In-Game) */}
              {!isHost && isInGame && (
                <>
                  {(currentMode === 'dama' || currentMode === 'snakes') && (
                    <div className="cozy-section">
                      <div className="cozy-row-between">
                        <div>
                          <span className="cozy-label">Turn Timer</span>
                          <p className="cozy-subtle-note">
                            {timerEnabled
                              ? `${timerDurationSec}s per turn (Host controlled)`
                              : 'Disabled by Host'}
                          </p>
                        </div>
                        <span
                          className={`cozy-chip ${timerEnabled ? 'active' : ''}`}
                          style={{ cursor: 'default' }}
                        >
                          <span
                            className={`chip-dot ${timerEnabled ? 'on' : 'off'}`}
                            aria-hidden="true"
                          />
                          <span>{timerEnabled ? `${timerDurationSec}s` : 'OFF'}</span>
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="cozy-section">
                    <p className="cozy-subtle-note">
                      Connected as Invited. Only the Host can switch games. Your
                      savestate is automatically preserved!
                    </p>
                    <button
                      type="button"
                      className="tertiary-text-btn danger"
                      onClick={() => {
                        onClose();
                        onLeaveJoinedRoom();
                      }}
                    >
                      Leave Room
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'rules' && (
            <div className="cozy-tab-pane rules-tab-pane">
              <RulesAccordion
                themeClass="dama-theme"
                icon={<CrownIcon size={20} />}
                title="Cat Dama (3D Filipino Rules)"
                subtitle="Mirrored POV • Mandatory Mayor Combos"
                isOpen={Boolean(expandedRules.dama)}
                onToggle={() => setExpandedRules((p) => ({ ...p, dama: !p.dama }))}
              >
                <RuleRow
                  color="pink"
                  icon={<PawIcon size={16} />}
                  title="Diagonal Step & Mirrored POV"
                  desc="Your cat pieces always start at the bottom of your screen. Normal cats (Tao) step 1 tile diagonally forward."
                />
                <RuleRow
                  color="coral"
                  icon={<SparkleIcon size={16} />}
                  title="Forward & Backward Pounce"
                  desc="Normal cats can jump over rival cats both forward AND backward diagonally to eat them!"
                />
                <RuleRow
                  color="amber"
                  icon={<CrownIcon size={16} />}
                  title="Mayor Mandatory Max Combo"
                  desc="Captures are mandatory! If multiple capture paths exist, you must pick the path that eats the most pieces."
                />
                <RuleRow
                  color="gold"
                  icon={<CrownIcon size={16} />}
                  title="Ascended Winged Dama King"
                  desc="Reach the top back row to evolve into a Royal Winged Dama that slides and jumps any distance diagonally!"
                />
              </RulesAccordion>

              <RulesAccordion
                themeClass="snakes-theme"
                icon={<SnakeLadderIcon size={20} />}
                title="Snakes & Ladders Race"
                subtitle="100 or 150 Tiles • Random Mystery Powerups"
                isOpen={Boolean(expandedRules.snakes)}
                onToggle={() => setExpandedRules((p) => ({ ...p, snakes: !p.snakes }))}
              >
                <RuleRow
                  color="sky"
                  icon={<SnakeLadderIcon size={16} />}
                  title="100-Tile Classic & 150-Tile Marathon"
                  desc="Host can pick 100 tiles or 150 tiles (with extra snakes, ladders, and mystery boxes for longer matches)."
                />
                <RuleRow
                  color="mint"
                  icon={<DiceFaceSvg value={6} size={18} />}
                  title="No Bonus Roll on 6 & Exact Finish"
                  desc="Rolling a 6 moves 6 tiles with no free bonus turn. Overshooting the final crown tile bounces your cat back!"
                />
                <RuleRow
                  color="purple"
                  icon={<SparkleIcon size={16} />}
                  title="Purple Star Mystery Powerups"
                  desc="Landing on a purple Star tile triggers the Game Corner roulette for 1 of 5 game-changing mystery powerups!"
                />

                <div className="rules-powerup-grid">
                  {POWERUP_CHIPS.map(([kind, name, desc]) => (
                    <div key={kind} className="rules-powerup-chip">
                      <PowerupIllustrationSvg kind={kind as any} size={26} />
                      <span>
                        <strong>{name}</strong> {desc}
                      </span>
                    </div>
                  ))}
                </div>
              </RulesAccordion>

              <RulesAccordion
                themeClass="uno-theme"
                icon={<UnoCardsIcon size={20} />}
                title="Cat Uno (2-Player + Extra Rules)"
                subtitle="2 Phones Only • Stacking +2/+4 • Combos"
                isOpen={Boolean(expandedRules.uno)}
                onToggle={() => setExpandedRules((p) => ({ ...p, uno: !p.uno }))}
              >
                <RuleRow
                  color="coral"
                  icon={<SparkleIcon size={16} />}
                  title="Match Color, Number, or Symbol"
                  desc="Play a matching card from your hand onto the discard pile. Wild cards let you choose any of the 4 colors!"
                />
                <RuleRow
                  color="sky"
                  icon={<UnoCardsIcon size={16} />}
                  title="Official 2-Player Skip & Reverse"
                  desc="Skip skips your partner so you play again immediately! Reverse acts as a U-Turn bouncing straight back to you!"
                />
                <RuleRow
                  color="gold"
                  icon={<PawIcon size={16} />}
                  title="Stacking Penalties"
                  desc="Stack +2 on +2 and +4 on +4 to pass higher penalty cards to your partner! The player who cannot counter must draw all stacked penalty cards!"
                />
              </RulesAccordion>

              <RulesAccordion
                themeClass="doodle-theme"
                icon={<DoodleClashIcon size={20} />}
                title="Doodle Clash (Draw & Guess Duel)"
                subtitle="4 Stages (Easy–Final) • Dynamic Timers (1m–2m) • 3–5 Guesses"
                isOpen={Boolean(expandedRules.doodle)}
                onToggle={() => setExpandedRules((p) => ({ ...p, doodle: !p.doodle }))}
              >
                <RuleRow
                  color="purple"
                  icon={<DoodleClashIcon size={16} />}
                  title="4 Progressive Stages: Easy → Medium → Hard → Final"
                  desc="Players alternate drawing across 4 escalating rounds. Drawing timers scale with difficulty: 1 min (Easy), 1 min 30 secs (Medium), and 2 mins (Hard &amp; Final)! Your secret word is shown for at least 3 seconds before the canvas opens."
                />
                <RuleRow
                  color="sky"
                  icon={<LightbulbIcon size={16} />}
                  title="Hearts &amp; Sacrifice Clues (3–5 Hearts)"
                  desc="Guesser gets 3 Hearts (Easy/Med) or 5 Hearts (Hard/Final). Wrong guesses reveal a letter and give Drawer +1 pt! Guesser can also sacrifice 1 ❤️ for a letter clue without giving points to the Drawer."
                />
                <RuleRow
                  color="gold"
                  icon={<SparkleIcon size={16} />}
                  title="Points Duel for the Cat Doodle Trophy"
                  desc="Solve the word to earn +3 pts (Easy/Med) or +5 pts (Hard/Final)! Drawer earns +1 pt per wrong guess. Highest score after 8 rounds wins the Cat Doodle Trophy!"
                />
              </RulesAccordion>

              <RulesAccordion
                themeClass="billiards-theme"
                icon={<BilliardsBallIcon size={20} />}
                title="Cat Billiards (8-Ball Pool)"
                subtitle="Solids vs Stripes • Ball in Hand on Fouls • Sink the 8 Last"
                isOpen={Boolean(expandedRules.billiards)}
                onToggle={() => setExpandedRules((p) => ({ ...p, billiards: !p.billiards }))}
              >
                <RuleRow
                  color="sky"
                  icon={<BilliardsBallIcon size={16} />}
                  title="Aim, Charge &amp; Strike"
                  desc="Tap or slide on the table to aim (fine-tune with ⟲ ⟳). Tap SHOOT to swing the power meter, then tap STRIKE to hit. Sink a ball of your group to shoot again!"
                />
                <RuleRow
                  color="purple"
                  icon={<PawIcon size={16} />}
                  title="Solids vs Stripes"
                  desc="The table is open after the break. The first player to legally sink a ball claims that group (Solids 1–7 or Stripes 9–15); your partner gets the other."
                />
                <RuleRow
                  color="gold"
                  icon={<SparkleIcon size={16} />}
                  title="Fouls &amp; the 8-Ball"
                  desc="Scratching, missing every ball, or hitting the wrong group first gives your partner Ball in Hand. Clear your group, then sink the 8 to win — sinking it early (or scratching on it) loses the match!"
                />
              </RulesAccordion>

              <RulesAccordion
                themeClass="pawpals-theme"
                icon={<PawPalsIcon size={20} />}
                title="Paw Pals (Co-op Platformer)"
                subtitle="2 Phones Only • 10 Levels • Co-op Adventure"
                isOpen={Boolean(expandedRules.pawpals)}
                onToggle={() => setExpandedRules((p) => ({ ...p, pawpals: !p.pawpals }))}
              >
                <RuleRow
                  color="sky"
                  icon={<PawPalsIcon size={16} />}
                  title="One Cat Each"
                  desc="Host plays Splash 💧 (swims through water, avoids yarn). Partner plays Fluff 🧶 (crosses yarn, avoids water). Thorns hurt both!"
                />
                <RuleRow
                  color="purple"
                  icon={<PawIcon size={16} />}
                  title="Hold Plates vs Hanging Cat Bells"
                  desc="Colored plates hold open matching gates, lifts, or dashed bridges only while someone stands on them. Hanging Cat Bells 🔔 stay unlocked forever once touched!"
                />
                <RuleRow
                  color="coral"
                  icon={<SparkleIcon size={16} />}
                  title="Bouncy Cushions &amp; Cat Bed"
                  desc="Step on bouncy paw cushions to jump extra high! Work together, collect 🐟 treats, and curl up in the cat bed to clear all 10 levels."
                />
              </RulesAccordion>

              {/* Minimal 1-Line Collapsible About Link */}
              <div className="cozy-about-wrap">
                <button
                  type="button"
                  className="about-link-btn"
                  onClick={() => setShowAbout((s) => !s)}
                >
                  {showAbout ? 'Hide About' : 'About • Crafted by Mhelric'}
                </button>
                {showAbout && (
                  <p className="cozy-about-text">
                    Cozy couple&apos;s board game arcade. Character profiles stay
                    saved on your device.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Pinned Primary Action Button (Hidden on Rules tab so full height is scrollable on small phones) */}
        {activeTab !== 'rules' && (
          <div className="cozy-modal-footer">
            <button type="submit" className="cozy-btn-primary">
              Save My Cat Profile
            </button>
          </div>
        )}

        {/* Exit Confirmation Modal (Save Progress and Exit | Don't Save and Exit) */}
        {exitConfirmOpen && (
          <div
            className="modal-backdrop"
            style={{ zIndex: 120, background: 'rgba(91, 42, 78, 0.65)' }}
            onClick={() => setExitConfirmOpen(false)}
          >
            <div
              className="modal-card anim-fade-scale"
              style={{
                maxWidth: '320px',
                padding: '18px 16px',
                textAlign: 'center',
                gap: '10px',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="confirm-popup-icon-badge">
                <PawIcon size={22} />
              </div>
              <h3 className="confirm-popup-title">Exit to Homescreen?</h3>
              <p className="confirm-popup-desc">
                Save your current progress in{' '}
                <strong>{getModeLabel(currentMode, snakesMaxTile)}</strong> before
                exiting?
              </p>
              <div className="popup-btn-row stacked">
                <button
                  type="button"
                  className="popup-btn-primary sticker-press"
                  onClick={() => {
                    playTapPop();
                    setExitConfirmOpen(false);
                    onClose();
                    onExitToMenu(true);
                  }}
                >
                  <span>Save Progress and Exit</span>
                </button>
                <button
                  type="button"
                  className="popup-btn-secondary danger sticker-press"
                  onClick={() => {
                    playTapPop();
                    setExitConfirmOpen(false);
                    onClose();
                    onExitToMenu(false);
                  }}
                >
                  <span>Don&apos;t Save and Exit</span>
                </button>
                <button
                  type="button"
                  className="popup-cancel-link"
                  onClick={() => setExitConfirmOpen(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Switch Game Confirmation Warning Modal */}
        {switchConfirmTarget && (
          <div
            className="modal-backdrop"
            style={{ zIndex: 120, background: 'rgba(91, 42, 78, 0.65)' }}
            onClick={() => setSwitchConfirmTarget(null)}
          >
            <div
              className="modal-card anim-fade-scale"
              style={{
                maxWidth: '320px',
                padding: '18px 16px',
                textAlign: 'center',
                gap: '10px',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="confirm-popup-icon-badge">
                <CrownIcon size={24} />
              </div>
              {switchConfirmTarget.step === 'save_choice' ? (
                <>
                  <h3 className="confirm-popup-title">
                    Switch to {switchConfirmTarget.label}?
                  </h3>
                  <p className="confirm-popup-desc">
                    Save your current progress in{' '}
                    <strong>{getModeLabel(currentMode, snakesMaxTile)}</strong>{' '}
                    before switching?
                  </p>
                  <div className="popup-btn-row stacked">
                    <button
                      type="button"
                      className="popup-btn-primary sticker-press"
                      onClick={() => {
                        playTapPop();
                        if (switchConfirmTarget.hasSaved) {
                          setSwitchConfirmTarget((prev) =>
                            prev
                              ? { ...prev, step: 'resume_choice', saveCurrentProgress: true }
                              : null
                          );
                        } else {
                          const { mode, maxTile } = switchConfirmTarget;
                          setSwitchConfirmTarget(null);
                          onHostSwitchGame(mode, maxTile, true, true);
                          onClose();
                        }
                      }}
                    >
                      <span>Save Progress and Switch to {switchConfirmTarget.label}</span>
                    </button>
                    <button
                      type="button"
                      className="popup-btn-secondary danger sticker-press"
                      onClick={() => {
                        playTapPop();
                        if (switchConfirmTarget.hasSaved) {
                          setSwitchConfirmTarget((prev) =>
                            prev
                              ? { ...prev, step: 'resume_choice', saveCurrentProgress: false }
                              : null
                          );
                        } else {
                          const { mode, maxTile } = switchConfirmTarget;
                          setSwitchConfirmTarget(null);
                          onHostSwitchGame(mode, maxTile, true, false);
                          onClose();
                        }
                      }}
                    >
                      <span>Don&apos;t Save and Switch to {switchConfirmTarget.label}</span>
                    </button>
                    <button
                      type="button"
                      className="popup-cancel-link"
                      onClick={() => setSwitchConfirmTarget(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h3 className="confirm-popup-title">
                    Continue Saved {switchConfirmTarget.label}?
                  </h3>
                  <p className="confirm-popup-desc">
                    You have a saved match of {switchConfirmTarget.label}. Would you
                    like to continue where you left off or start a fresh match?
                  </p>
                  <div className="popup-btn-row stacked">
                    <button
                      type="button"
                      className="popup-btn-primary sticker-press"
                      onClick={() => {
                        playTapPop();
                        const { mode, maxTile, saveCurrentProgress } = switchConfirmTarget;
                        setSwitchConfirmTarget(null);
                        onHostSwitchGame(mode, maxTile, false, saveCurrentProgress);
                        onClose();
                      }}
                    >
                      <PawIcon size={14} />
                      <span>Continue Saved Match</span>
                    </button>
                    <button
                      type="button"
                      className="popup-btn-secondary sticker-press"
                      onClick={() => {
                        playTapPop();
                        const { mode, maxTile, saveCurrentProgress } = switchConfirmTarget;
                        setSwitchConfirmTarget(null);
                        onHostSwitchGame(mode, maxTile, true, saveCurrentProgress);
                        onClose();
                      }}
                    >
                      <span>Start New Game</span>
                    </button>
                    <button
                      type="button"
                      className="popup-cancel-link"
                      onClick={() => setSwitchConfirmTarget(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
