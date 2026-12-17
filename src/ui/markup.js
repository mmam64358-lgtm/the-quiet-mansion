export default `<div class="game-viewport" id="gameViewport">

    

    <!-- =========================================================
         SCREEN 1: MAIN MENU
         ========================================================= -->
    <section class="screen is-active" id="screen-main-menu" aria-label="Main Menu">
      <div class="screen-bg bg-main-menu"></div>
      <div class="vignette"></div>
      <div class="atmosphere-layer" id="rainLayer"></div>

      <div class="main-menu-content">
        <header class="title-lockup">
          <div class="title-eyebrow">BLACKWOOD ESTATE · 1894</div>
          <h1 class="game-title">
            <span>THE QUIET</span>
            MANSION
          </h1>
          <div class="title-divider">
            <div class="title-divider-line"></div>
            <div class="title-divider-diamond"></div>
          </div>
        </header>

        <nav class="menu-nav" aria-label="Main Navigation">
          <button class="mansion-btn mansion-btn--primary" id="btnNewGame">
            <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
              <circle cx="7.5" cy="15.5" r="4.5"/>
              <path d="M11 12l9-9M16 7l3 3M19 4l2 2"/>
            </svg>
            <span class="btn-label">NEW GAME</span>
            <span class="btn-ornament"></span>
          </button>

          <button class="mansion-btn" id="btnContinue">
            <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
              <path d="M5 4h14v17l-7-4-7 4V4z"/>
            </svg>
            <span class="btn-label">CONTINUE</span>
            <span class="btn-ornament"></span>
          </button>

          <button class="mansion-btn" id="btnSettings">
            <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
              <circle cx="12" cy="12" r="3"/>
              <path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12"/>
            </svg>
            <span class="btn-label">SETTINGS</span>
            <span class="btn-ornament"></span>
          </button>

          <button class="mansion-btn" id="btnExit">
            <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            <span class="btn-label">EXIT</span>
            <span class="btn-ornament"></span>
          </button>
        </nav>
      </div>

      <div class="version-tag">E · interact   Shift · sprint   Esc · pause   M · mute</div>
    </section>

    <!-- =========================================================
         SCREEN 2: VICTORY
         ========================================================= -->
    <section class="screen" id="screen-victory" aria-label="Victory">
      <div class="screen-bg bg-victory"></div>
      <div class="vignette"></div>
      <div class="victory-rays" aria-hidden="true"></div>
      <div class="relic-glow-aura" aria-hidden="true"></div>
      <canvas class="vfx-canvas" id="victoryCanvas" aria-hidden="true"></canvas>
      <div class="atmosphere-layer" id="motesLayer"></div>

      <div class="results-stage">
        <div class="results-panel results-panel--victory">
          <h2 class="panel-title congrats-title">CONGRATULATIONS</h2>
          <p class="congrats-subtitle">YOU DID IT!</p><p class="run-stats" id="runStats"></p>
          <div class="congrats-sparkle" aria-hidden="true"></div>

          <div class="panel-actions" style="margin-top: 2.2rem;">
            <button class="mansion-btn" data-goto="screen-main-menu">
              <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
                <path d="M3 10.5L12 3l9 7.5V21h-6v-6H9v6H3V10.5z"/>
              </svg>
              <span class="btn-label">MAIN MENU</span>
              <span class="btn-ornament"></span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- =========================================================
         SCREEN 3: DEFEAT
         ========================================================= -->
    <section class="screen" id="screen-defeat" aria-label="Defeat">
      <div class="screen-bg bg-defeat"></div>
      <div class="vignette vignette--center vignette--defeat-pulse"></div>
      <div class="crimson-flash" aria-hidden="true"></div>
      <div class="crimson-wave" aria-hidden="true"></div>
      <div class="crimson-glow-aura" aria-hidden="true"></div>
      <div class="ghost-eyes" aria-hidden="true"><span></span><span></span></div>
      <canvas class="vfx-canvas" id="defeatCanvas" aria-hidden="true"></canvas>
      <div class="atmosphere-layer" id="crimsonMotesLayer">
        <div class="fog-layer"></div>
      </div>

      <div class="results-stage results-stage--center">
        <div class="results-panel results-panel--defeat">
          <h2 class="panel-title panel-title--gameover">GAME OVER</h2>
          <p class="panel-subtitle panel-subtitle--youlost">YOU LOST</p>

          <div class="panel-actions">
            <button class="mansion-btn mansion-btn--primary mansion-btn--spectral" id="btnRetry">
              <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/>
                <path d="M3 3v5h5"/>
              </svg>
              <span class="btn-label">TRY AGAIN</span>
              <span class="btn-ornament"></span>
            </button>

            <button class="mansion-btn" data-goto="screen-main-menu">
              <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
                <path d="M3 10.5L12 3l9 7.5V21h-6v-6H9v6H3V10.5z"/>
              </svg>
              <span class="btn-label">MAIN MENU</span>
              <span class="btn-ornament"></span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- =========================================================
         SETTINGS MODAL
         ========================================================= -->
    <div class="modal-backdrop" id="settingsModal" aria-hidden="true">
      <div class="settings-card">
        <div class="panel-eyebrow">MANSION ARCHIVES</div>
        <h3 class="panel-title" style="font-size: 1.8rem; margin-bottom: 1.2rem;">SETTINGS</h3>
        <div class="setting-row">
          <span>Master Volume</span>
          <input type="range" min="0" max="100" value="80" />
        </div>
        <div class="setting-row">
          <span>Atmospheric Rain</span>
          <input type="range" min="0" max="100" value="65" />
        </div>
        <div class="setting-row">
          <span>Touch Controls</span>
          <button type="button" class="setting-toggle-btn" id="btnTouchMode">AUTO</button>
        </div>
        <div class="setting-row" style="border-bottom: none; margin-bottom: 1.4rem;">
          <span>Film Grain &amp; Vignette</span>
          <span style="color: var(--brass-bright); font-family: var(--font-display); font-size: 0.85rem;">ENABLED</span>
        </div>
        <button class="mansion-btn" id="btnCloseSettings">
          <span class="btn-label" style="text-align: center;">RETURN</span>
        </button>
      </div>
    </div>

  </div>

  `;
