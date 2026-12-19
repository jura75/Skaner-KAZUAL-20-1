javascript:(function(){
  if (typeof game_data === 'undefined') {
    alert('Откройте игру Война Племен!');
    return;
  }

  // 1. Инициализация twLib
  if (typeof window.twLib === 'undefined') {
    window.twLib = {
      queues: null,
      init: function () {
        if (this.queues === null) {
          this.queues = this.queueLib.createQueues(5);
        }
      },
      queueLib: {
        maxAttempts: 3,
        Item: function (action, arg, promise = null) {
          this.action = action;
          this.arguments = arg;
          this.promise = promise;
          this.attempts = 0;
        },
        Queue: function () {
          this.list = [];
          this.working = false;
          this.length = 0;
          this.doNext = function () {
            let item = this.dequeue();
            let self = this;
            if (item.action === 'openWindow') {
              window.open(...item.arguments).addEventListener('DOMContentLoaded', function () {
                self.start();
              });
            } else {
              $[item.action](...item.arguments).done(function () {
                item.promise.resolve.apply(null, arguments);
                self.start();
              }).fail(function () {
                item.attempts += 1;
                if (item.attempts < twLib.queueLib.maxAttempts) {
                  self.enqueue(item, true);
                } else {
                  item.promise.reject.apply(null, arguments);
                }
                self.start();
              });
            }
          };
          this.start = function () {
            if (this.length) {
              this.working = true;
              this.doNext();
            } else {
              this.working = false;
            }
          };
          this.dequeue = function () {
            this.length -= 1;
            return this.list.shift();
          };
          this.enqueue = function (item, front = false) {
            (front) ? this.list.unshift(item) : this.list.push(item);
            this.length += 1;
            if (!this.working) {
              this.start();
            }
          };
        },
        createQueues: function (amount) {
          let arr = [];
          for (let i = 0; i < amount; i++) {
            arr[i] = new twLib.queueLib.Queue();
          }
          return arr;
        },
        addItem: function (item) {
          let leastBusyQueue = twLib.queues.map(q => q.length).reduce((next, curr) => (curr < next) ? curr : next, 0);
          twLib.queues[leastBusyQueue].enqueue(item);
        },
        orchestrator: function (type, arg) {
          let promise = $.Deferred();
          let item = new twLib.queueLib.Item(type, arg, promise);
          twLib.queueLib.addItem(item);
          return promise;
        }
      },
      ajax: function () { return twLib.queueLib.orchestrator('ajax', arguments); },
      get: function () { return twLib.queueLib.orchestrator('get', arguments); },
      post: function () { return twLib.queueLib.orchestrator('post', arguments); },
      openWindow: function () {
        let item = new twLib.queueLib.Item('openWindow', arguments);
        twLib.queueLib.addItem(item);
      }
    };
    window.twLib.init();
  }

  const version = 'v23.3 (Overrides + Direction + Spot Check)';
  const coordinateRegex = /\d{1,3}\|\d{1,3}/g;

  let globalDraggingState = { isDragging: false, targetWin: null, startX: 0, startY: 0, startLeft: 0, startTop: 0 };
  let globalResizingState = { isResizing: false, targetWin: null, resizeDir: '', startX: 0, startY: 0, startWidth: 0, startHeight: 0, startLeft: 0, startTop: 0 };

  if (!window._globalWindowEngineInitialized) {
    window._globalWindowEngineInitialized = true;
    document.addEventListener('mousemove', (e) => {
      if (globalDraggingState.isDragging && globalDraggingState.targetWin) {
        const dx = e.clientX - globalDraggingState.startX;
        const dy = e.clientY - globalDraggingState.startY;
        globalDraggingState.targetWin.style.left = `${globalDraggingState.startLeft + dx}px`;
        globalDraggingState.targetWin.style.top = `${globalDraggingState.startTop + dy}px`;
      }
      if (globalResizingState.isResizing && globalResizingState.targetWin) {
        const activeContainer = globalResizingState.targetWin;
        const dx = e.clientX - globalResizingState.startX;
        const dy = e.clientY - globalResizingState.startY;
        const dir = globalResizingState.resizeDir;

        if (dir.includes('right')) { activeContainer.style.width = `${Math.max(580, globalResizingState.startWidth + dx)}px`; activeContainer.style.maxWidth = 'none'; }
        if (dir.includes('bottom')) { activeContainer.style.height = `${Math.max(450, globalResizingState.startHeight + dy)}px`; activeContainer.style.maxHeight = 'none'; }
        if (dir.includes('left')) {
          const newWidth = globalResizingState.startWidth - dx;
          if (newWidth >= 580) { activeContainer.style.width = `${newWidth}px`; activeContainer.style.left = `${globalResizingState.startLeft + dx}px`; activeContainer.style.maxWidth = 'none'; }
        }
        if (dir.includes('top')) {
          const newHeight = globalResizingState.startHeight - dy;
          if (newHeight >= 450) { activeContainer.style.height = `${newHeight}px`; activeContainer.style.top = `${globalResizingState.startTop + dy}px`; activeContainer.style.maxWidth = 'none'; }
        }
      }
    });
    document.addEventListener('mouseup', () => {
      globalDraggingState.isDragging = false; globalDraggingState.targetWin = null;
      globalResizingState.isResizing = false; globalResizingState.targetWin = null;
    });
  }

  function makeWindowInteractive(windowElemId, headerElemId) {
    const $window = $(`#${windowElemId}`);
    const $header = $(`#${headerElemId}`);
    if (!$window.length || !$header.length) return;
    const winDom = $window.get(0);

    $header.off('mousedown').on('mousedown', (e) => {
      if (['BUTTON', 'INPUT', 'LABEL', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      globalDraggingState.isDragging = true; globalDraggingState.targetWin = winDom;
      globalDraggingState.startX = e.clientX; globalDraggingState.startY = e.clientY;
      const rect = winDom.getBoundingClientRect();
      globalDraggingState.startLeft = rect.left; globalDraggingState.startTop = rect.top;
      e.preventDefault();
    });

    $window.find('.resize-handle').off('mousedown').on('mousedown', (e) => {
      globalResizingState.isResizing = true; globalResizingState.targetWin = winDom;
      globalResizingState.resizeDir = e.target.className.replace('resize-handle ', '');
      globalResizingState.startX = e.clientX; globalResizingState.startY = e.clientY;
      const rect = winDom.getBoundingClientRect();
      globalResizingState.startWidth = rect.width; globalResizingState.startHeight = rect.height;
      globalResizingState.startLeft = rect.left; globalResizingState.startTop = rect.top;
      e.stopPropagation(); e.preventDefault();
    });
  }

  $('#twAdvancedScannerWin').remove();

  const overridesKey = `tw_scanner_overrides_${game_data.world}`;
  function loadOverrides() {
    try {
      const parsed = JSON.parse(localStorage.getItem(overridesKey) || '{}');
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (e) {
      return {};
    }
  }
  function saveOverrides(mapObj) {
    localStorage.setItem(overridesKey, JSON.stringify(mapObj || {}));
  }
  function normalizeNameKey(name) {
    return String(name || '').trim().toLowerCase();
  }

  let savedEnemy = localStorage.getItem(`tw_scanner_enemy_${game_data.world}`) || '';
  let savedOwn = localStorage.getItem(`tw_scanner_own_${game_data.world}`) || '';
  let savedMaxDist = localStorage.getItem(`tw_scanner_maxdist_${game_data.world}`) || '';
  let savedHideReservations = localStorage.getItem(`tw_scanner_hidereservations_${game_data.world}`) === 'true';
  let savedShowUnpaired = localStorage.getItem(`tw_scanner_showunpaired_${game_data.world}`) !== 'false';
  let savedBpThreshold = localStorage.getItem(`tw_scanner_bpthreshold_${game_data.world}`) || '1500';
  let savedRatioDir = localStorage.getItem(`tw_scanner_ratiodir_${game_data.world}`) || 'one_way';

  let savedRatioMode = localStorage.getItem(`tw_scanner_ratiomode_${game_data.world}`) || 'auto';
  let savedCustomRatio = localStorage.getItem(`tw_scanner_customratio_${game_data.world}`) || '20';
  let savedCasualPct = localStorage.getItem(`tw_scanner_casualpct_${game_data.world}`) || '20';

  function formatPoints(num) {
    return Number(num || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function parseWorldConfigXml(xmlText) {
    let cfg = { ratio: 20, ratioDays: 0, speed: null, unitSpeed: null };
    if (!xmlText) return cfg;
    try {
      let doc = new DOMParser().parseFromString(xmlText, 'text/xml');
      let ratioEl = doc.querySelector('config > ratio, ratio');
      let daysEl = doc.querySelector('config > ratio_days, ratio_days');
      let speedEl = doc.querySelector('config > speed, speed');
      let unitSpeedEl = doc.querySelector('config > unit_speed, unit_speed');
      if (ratioEl && ratioEl.textContent.trim() !== '') {
        let r = parseFloat(ratioEl.textContent.trim());
        if (!isNaN(r) && r > 0) cfg.ratio = r;
      }
      if (daysEl && daysEl.textContent.trim() !== '') {
        cfg.ratioDays = parseInt(daysEl.textContent.trim(), 10) || 0;
      }
      if (speedEl) cfg.speed = speedEl.textContent.trim();
      if (unitSpeedEl) cfg.unitSpeed = unitSpeedEl.textContent.trim();
    } catch (e) {}
    return cfg;
  }

  function getEffectiveRatioFactor(mode, customRatioVal, worldCfg) {
    if (mode === 'auto') return (worldCfg && worldCfg.ratio > 0) ? worldCfg.ratio : 20;
    if (mode === '20_1') return 20;
    if (mode === 'custom_ratio') return Math.max(1, parseFloat(customRatioVal) || 20);
    return Infinity;
  }

  function getAttackWindowRange(points, mode, customRatioVal, casualPctVal, worldCfg) {
    points = Number(points) || 0;
    if (mode === 'off') return { min: 0, max: Infinity };
    if (mode === 'casual') {
      const pct = (parseFloat(casualPctVal) || 20) / 100;
      return { min: Math.ceil(points * (1 - pct)), max: Math.floor(points * (1 + pct)) };
    }
    const f = getEffectiveRatioFactor(mode, customRatioVal, worldCfg);
    if (!isFinite(f)) return { min: 0, max: Infinity };
    return { min: Math.ceil(points / f), max: points * f };
  }

  function evaluatePairAttackability(ownPlayer, enemyPlayer, mode, customRatioVal, casualPctVal, ratioDir, maxDist, minDist, worldCfg, overrideStatus) {
    if (overrideStatus === 'block') {
      return { canAttack: false, reasons: ['ручной блок (рестарт/защита)'], overridden: 'block' };
    }
    if (overrideStatus === 'allow') {
      if (maxDist !== null && !(minDist <= maxDist)) {
        return { canAttack: false, reasons: [`дистанция ${minDist.toFixed(1)} > ${maxDist}`], overridden: 'allow' };
      }
      return { canAttack: true, reasons: [], overridden: 'allow' };
    }

    let ownPts = Number(ownPlayer.points) || 0;
    let enemyPts = Number(enemyPlayer.points) || 0;
    let reasons = [];

    if (ownPts <= 0 || enemyPts <= 0) {
      reasons.push('нет очков');
    } else if (mode !== 'off') {
      let fwd = getAttackWindowRange(ownPts, mode, customRatioVal, casualPctVal, worldCfg);
      let okFwd = enemyPts >= fwd.min && enemyPts <= fwd.max;
      let okRev = true;
      if (ratioDir === 'both') {
        let rev = getAttackWindowRange(enemyPts, mode, customRatioVal, casualPctVal, worldCfg);
        okRev = ownPts >= rev.min && ownPts <= rev.max;
      }
      if (!okFwd || !okRev) {
        reasons.push(`соотношение (окно врага: ${formatPoints(fwd.min)}–${formatPoints(fwd.max)})`);
      }
    }

    if (maxDist !== null && !(minDist <= maxDist)) {
      reasons.push(`дистанция ${minDist.toFixed(1)} > ${maxDist}`);
    }

    return { canAttack: reasons.length === 0, reasons: reasons, overridden: null };
  }

  function getPointsTier(points) {
    if (points >= 500000) return { id: 'tier_1', title: '🔥 ТОП-лига врагов (500 000+ очк.)', color: '#7d0f0f', bg: '#fdecea' };
    if (points >= 150000) return { id: 'tier_2', title: '⚔️ Высшая лига врагов (150 000 – 500 000 очк.)', color: '#8c4a00', bg: '#fff4e5' };
    if (points >= 50000)  return { id: 'tier_3', title: '🛡️ Средняя лига врагов (50 000 – 150 000 очк.)', color: '#1b5e20', bg: '#e8f5e9' };
    if (points >= 15000)  return { id: 'tier_4', title: '🌱 Малая лига врагов (15 000 – 50 000 очк.)', color: '#0d47a1', bg: '#e3f2fd' };
    return { id: 'tier_5', title: '🐣 Стартовая лига врагов (до 15 000 очк.)', color: '#4a148c', bg: '#f3e5f5' };
  }

  let panelHtml = `
  <div id="twAdvancedScannerWin" style="position:fixed; top:35px; left:50px; z-index:99999; background:#f4e4bc; border:2px solid #7d510f; width:1000px; height:860px; box-shadow:0 0 15px rgba(0,0,0,0.5); display:flex; flex-direction:column; border-radius:6px; font-family:Verdana; font-size:11px;">
      <div class="resize-handle resize-top" style="position:absolute; top:-8px; left:0; right:0; height:16px; cursor:n-resize; z-index:999999;"></div>
      <div class="resize-handle resize-bottom" style="position:absolute; bottom:-8px; left:0; right:0; height:16px; cursor:s-resize; z-index:999999;"></div>
      <div class="resize-handle resize-left" style="position:absolute; top:0; bottom:0; left:-8px; width:16px; cursor:w-resize; z-index:999999;"></div>
      <div class="resize-handle resize-right" style="position:absolute; top:0; bottom:0; right:-8px; width:16px; cursor:e-resize; z-index:999999;"></div>

      <div id="twScannerHeader" style="background:linear-gradient(to bottom, #f4e4bc 0%, #e3c696 100%); border-bottom:1px solid #7d510f; padding:8px 10px; display:flex; justify-content:space-between; align-items:center; cursor:move; user-select:none; flex-shrink:0;">
          <h3 style="margin:0; color:#5b3511; font-size:14px;">🎯 Враг сверху → Деревни → Список наших игроков <small style="font-size:10px; color:darkblue">(${version})</small></h3>
          <button class="btn btn-default" onclick="$('#twAdvancedScannerWin').remove();" style="padding:2px 6px; font-weight:bold; background:#d9534f; color:#fff; border:1px solid #b52b27; cursor:pointer;">✕</button>
      </div>

      <div style="padding:10px; flex-grow:1; overflow:hidden; display:flex; flex-direction:column; gap:8px;">
          <div style="background:#e9f5e9; border:1px solid #81c784; padding:6px 10px; border-radius:4px; display:flex; gap:10px; align-items:center; flex-wrap:wrap; justify-content:space-between; flex-shrink:0;">
              <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                  <b style="color:#1b5e20;">⚖️ Соотношение:</b>
                  <select id="twRatioMode" style="padding:2px 6px; font-weight:bold;">
                      <option value="auto" ${savedRatioMode === 'auto' ? 'selected' : ''}>Авто из настроек мира</option>
                      <option value="20_1" ${savedRatioMode === '20_1' ? 'selected' : ''}>20 к 1 (Стандарт)</option>
                      <option value="casual" ${savedRatioMode === 'casual' ? 'selected' : ''}>Казуал (±% от очков)</option>
                      <option value="custom_ratio" ${savedRatioMode === 'custom_ratio' ? 'selected' : ''}>Свой коэфф. (X к 1)</option>
                      <option value="off" ${savedRatioMode === 'off' ? 'selected' : ''}>Без лимита</option>
                  </select>
                  <select id="twRatioDir" style="padding:2px 6px;">
                      <option value="one_way" ${savedRatioDir === 'one_way' ? 'selected' : ''}>В одну сторону (свой → враг)</option>
                      <option value="both" ${savedRatioDir === 'both' ? 'selected' : ''}>Двусторонний коридор</option>
                  </select>
                  <div id="twCustomRatioBox" style="display:${savedRatioMode === 'custom_ratio' ? 'flex' : 'none'}; align-items:center; gap:4px;">
                      <input type="number" id="twCustomRatio" value="${savedCustomRatio}" min="1" max="100" style="width:45px; padding:2px; text-align:center;">
                      <span>к 1</span>
                  </div>
                  <div id="twCasualPctBox" style="display:${savedRatioMode === 'casual' ? 'flex' : 'none'}; align-items:center; gap:4px;">
                      <span>±</span>
                      <input type="number" id="twCasualPct" value="${savedCasualPct}" min="1" max="100" style="width:45px; padding:2px; text-align:center;">
                      <span>%</span>
                  </div>
                  <span style="font-size:10px; color:#2e7d32;">
                      Порог защиты новичка (оценка): <input type="number" id="twBpThreshold" value="${savedBpThreshold}" min="0" step="100" style="width:62px; padding:1px 3px; text-align:center;">
                  </span>
              </div>
              <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
                  <label style="cursor:pointer; color:#5b3511; font-weight:bold;"><input type="checkbox" id="twShowUnpaired" ${savedShowUnpaired?'checked':''}> Показывать «нет пары»</label>
                  <label style="cursor:pointer; color:#b71c1c; font-weight:bold;"><input type="checkbox" id="twHideReservations" ${savedHideReservations?'checked':''}> Убирать бронь</label>
              </div>
          </div>

          <div id="twWorldConfigBar" style="background:#fff8e1; border:1px solid #e0c070; padding:4px 8px; border-radius:4px; font-size:10px; color:#5b3511; flex-shrink:0;">
              Настройки мира: <i>загрузятся при сканировании</i>. Дамп карты не содержит дату рестарта и таймер защиты новичка — используйте кнопки исключений на карточке врага и точечную проверку.
          </div>

          <div style="display:flex; gap:8px; flex-shrink:0;">
              <div style="flex:2;">
                  <label><b>Враги (племена или ники через запятую):</b></label><br>
                  <input type="text" id="twEnemyInput" value="${savedEnemy}" style="width:100%; padding:3px;" placeholder="например: [TRASH], Like a Wind">
              </div>
              <div style="flex:2;">
                  <label><b>Свои (племена или ники через запятую):</b></label><br>
                  <input type="text" id="twOwnInput" value="${savedOwn}" style="width:100%; padding:3px;" placeholder="например: [SOUL], вита, Sever 444, НОПР">
              </div>
              <div style="flex:1;">
                  <label><b>Макс. дистанция (кл.):</b></label><br>
                  <input type="number" id="twMaxDist" value="${savedMaxDist}" placeholder="без лимита" style="width:100%; padding:3px;">
              </div>
          </div>

          <button id="twStartScanBtn" style="background:#7d0f0f; color:#fff; border:1px solid #4a0606; padding:8px; cursor:pointer; font-weight:bold; font-size:12px; flex-shrink:0;">🚀 Построить список по врагам</button>

          <div id="twScanResults" style="background:#fff; border:1px solid #7d510f; padding:8px; flex-grow:1; overflow-y:auto; border-radius:4px;">
              Введите теги и нажмите <b>«Построить список по врагам»</b>.
          </div>
      </div>
  </div>`;

  $('body').append(panelHtml);
  makeWindowInteractive('twAdvancedScannerWin', 'twScannerHeader');

  window.twEnemyFirstData = null;

  $('#twRatioMode').on('change', function() {
    let val = $(this).val();
    $('#twCustomRatioBox').css('display', val === 'custom_ratio' ? 'flex' : 'none');
    $('#twCasualPctBox').css('display', val === 'casual' ? 'flex' : 'none');
    saveStateToStorage();
  });

  function saveStateToStorage() {
    localStorage.setItem(`tw_scanner_enemy_${game_data.world}`, $('#twEnemyInput').val());
    localStorage.setItem(`tw_scanner_own_${game_data.world}`, $('#twOwnInput').val());
    localStorage.setItem(`tw_scanner_maxdist_${game_data.world}`, $('#twMaxDist').val());
    localStorage.setItem(`tw_scanner_hidereservations_${game_data.world}`, $('#twHideReservations').is(':checked'));
    localStorage.setItem(`tw_scanner_showunpaired_${game_data.world}`, $('#twShowUnpaired').is(':checked'));
    localStorage.setItem(`tw_scanner_bpthreshold_${game_data.world}`, $('#twBpThreshold').val());
    localStorage.setItem(`tw_scanner_ratiodir_${game_data.world}`, $('#twRatioDir').val());
    localStorage.setItem(`tw_scanner_ratiomode_${game_data.world}`, $('#twRatioMode').val());
    localStorage.setItem(`tw_scanner_customratio_${game_data.world}`, $('#twCustomRatio').val());
    localStorage.setItem(`tw_scanner_casualpct_${game_data.world}`, $('#twCasualPct').val());
  }

  $('#twAdvancedScannerWin input, #twAdvancedScannerWin select').on('input change', function() {
    saveStateToStorage();
    let id = $(this).attr('id');
    if (['twHideReservations', 'twShowUnpaired', 'twBpThreshold', 'twRatioDir', 'twRatioMode', 'twCustomRatio', 'twCasualPct', 'twMaxDist'].includes(id) && window.twEnemyFirstData) {
      let maxDistVal = $('#twMaxDist').val().trim();
      window.twEnemyFirstData.maxDist = maxDistVal !== '' ? parseFloat(maxDistVal) : null;
      renderEnemyFirstBlocks();
    }
  });

  function renderEnemyFirstBlocks() {
    let data = window.twEnemyFirstData;
    let $resBox = $('#twScanResults');
    if (!data) return;

    let hideReservations = $('#twHideReservations').is(':checked');
    let showUnpaired = $('#twShowUnpaired').is(':checked');
    let ratioMode = $('#twRatioMode').val();
    let ratioDir = $('#twRatioDir').val();
    let customRatioVal = $('#twCustomRatio').val();
    let casualPctVal = $('#twCasualPct').val();
    let bpThreshold = Math.max(0, parseInt($('#twBpThreshold').val(), 10) || 0);
    let worldCfg = data.worldConfig || { ratio: 20, ratioDays: 0 };
    let overrides = loadOverrides();

    let tiersMap = {};
    let pairedCount = 0;
    let unpairedCount = 0;

    data.enemyPlayers.forEach(ep => {
      let validVillages = ep.villages.filter(ev => !(hideReservations && ev.isReserved));
      if (validVillages.length === 0) return;

      let nameKey = normalizeNameKey(ep.name);
      let overrideStatus = overrides[nameKey] || null;

      let evaluated = [];
      data.ownPlayers.forEach(op => {
        let minD = Infinity;
        validVillages.forEach(v => {
          let dist = Math.sqrt(Math.pow(v.x - op.sampleX, 2) + Math.pow(v.y - op.sampleY, 2));
          if (dist < minD) minD = dist;
        });

        let check = evaluatePairAttackability(op, ep, ratioMode, customRatioVal, casualPctVal, ratioDir, data.maxDist, minD, worldCfg, overrideStatus);
        evaluated.push({
          ownName: op.name,
          allyTag: op.allyTag,
          points: op.points,
          minDist: minD,
          canAttack: check.canAttack,
          reasons: check.reasons
        });
      });

      let allowedAttackers = evaluated.filter(e => e.canAttack).sort((a, b) => a.minDist - b.minDist);
      let blockedAttackers = evaluated.filter(e => !e.canAttack).sort((a, b) => a.minDist - b.minDist);

      let hasPair = allowedAttackers.length > 0;
      if (!hasPair && !showUnpaired) return;

      if (hasPair) pairedCount++;
      else unpairedCount++;

      let tier = getPointsTier(ep.points);
      if (!tiersMap[tier.id]) tiersMap[tier.id] = { meta: tier, items: [] };

      let winRange = getAttackWindowRange(ep.points, ratioMode, customRatioVal, casualPctVal, worldCfg);
      let rangeText = ratioMode === 'off' ? 'Без ограничений' : `${formatPoints(winRange.min)} — ${formatPoints(winRange.max)} очк.`;
      let bpRiskBadge = (bpThreshold > 0 && ep.points > 0 && ep.points <= bpThreshold)
        ? ' <span style="background:#fff3cd; color:#7a4f01; border:1px solid #e0b84c; border-radius:3px; padding:1px 5px; font-size:10px; font-weight:bold;">⚠️ риск защиты новичка</span>'
        : '';
      let overrideBadge = overrideStatus === 'allow'
        ? ' <span style="background:#e8f5e9; color:#1b5e20; border:1px solid #81c784; border-radius:3px; padding:1px 5px; font-size:10px; font-weight:bold;">✅ разрешено вручную</span>'
        : (overrideStatus === 'block'
          ? ' <span style="background:#fdecea; color:#7d0f0f; border:1px solid #ef9a9a; border-radius:3px; padding:1px 5px; font-size:10px; font-weight:bold;">🔒 блок/рестарт вручную</span>'
          : '');

      let firstVillage = validVillages[0];
      let spotCheckUrl = `${window.location.origin}/game.php?village=${game_data.village.id}&screen=place&target=${firstVillage.id}`;

      let coordsList = validVillages.map(v => `<a href="${v.mapUrl}" target="_blank" style="color:#0d47a1; text-decoration:underline; font-weight:bold;">${v.coord}</a>`).join(', ');

      let allowedHtml = allowedAttackers.length
        ? allowedAttackers.map((atk, i) => `
            <div style="background:#f1f8e9; border:1px solid #a5d6a7; padding:4px 8px; border-radius:3px; display:flex; justify-content:space-between; align-items:center;">
              <span><b>${i + 1}. ✅ Можно:</b> ${escapeHtml(atk.ownName)} <span style="color:#666;">[${escapeHtml(atk.allyTag)}]</span> — <span style="color:#1b5e20; font-weight:bold;">${formatPoints(atk.points)} очк.</span></span>
              <span style="font-size:10px; color:#2e7d32;">Дистанция: <b>${atk.minDist.toFixed(1)} п.</b></span>
            </div>
          `).join('')
        : `<div style="background:#f5f5f5; border:1px dashed #999; color:#555; padding:6px 8px; border-radius:3px; font-size:11px;"><b>нет пары</b></div>`;

      let blockedHtml = blockedAttackers.length
        ? `<details style="margin-top:5px;">
             <summary style="cursor:pointer; color:#8d6e63; font-size:10px; font-weight:bold;">⛔ Нельзя атаковать по правилам/дистанции (${blockedAttackers.length})</summary>
             <div style="display:flex; flex-direction:column; gap:3px; margin-top:4px;">
               ${blockedAttackers.slice(0, 8).map(atk => `
                 <div style="background:#fafafa; border:1px solid #e0e0e0; padding:3px 7px; border-radius:3px; display:flex; justify-content:space-between; font-size:10px; color:#666;">
                   <span>${escapeHtml(atk.ownName)} [${escapeHtml(atk.allyTag)}] — ${formatPoints(atk.points)} очк.</span>
                   <span>${escapeHtml(atk.reasons.join(', '))}</span>
                 </div>
               `).join('')}
               ${blockedAttackers.length > 8 ? `<div style="font-size:10px; color:#888;">...ещё ${blockedAttackers.length - 8}</div>` : ''}
             </div>
           </details>`
        : '';

      let blockHtml = `
      <div style="border:1px solid ${hasPair ? '#c1a264' : '#c7c7c7'}; background:${hasPair ? '#fffcf2' : '#fafafa'}; border-radius:5px; margin-bottom:8px; padding:8px;">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e3c696; padding-bottom:4px; margin-bottom:6px; gap:6px; flex-wrap:wrap;">
          <div>
            <b style="font-size:12px; color:#7d0f0f;">🎯 Враг: ${escapeHtml(ep.name)}</b> <span style="color:#666;">[${escapeHtml(ep.allyTag)}]</span> — <span style="color:#000; font-weight:bold;">${formatPoints(ep.points)} очк.</span>${bpRiskBadge}${overrideBadge}
            ${!hasPair ? '<span style="margin-left:6px; background:#eee; color:#444; border:1px solid #bbb; border-radius:3px; padding:1px 6px; font-size:10px; font-weight:bold;">нет пары</span>' : ''}
          </div>
          <div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
            <span style="font-size:10px; background:#f4e4bc; padding:2px 6px; border-radius:3px; border:1px solid #d8c29d;">
              🎯 Окно: <b>${rangeText}</b>
            </span>
            <a href="${spotCheckUrl}" target="_blank" style="font-size:10px; background:#e3f2fd; color:#0d47a1; border:1px solid #90caf9; border-radius:3px; padding:2px 6px; text-decoration:none; font-weight:bold;">🔍 Проверить</a>
            <button class="twOverrideBtn" data-player="${escapeHtml(nameKey)}" data-mode="allow" style="font-size:10px; padding:1px 5px; cursor:pointer; background:#e8f5e9; border:1px solid #66bb6a; border-radius:3px;">✅</button>
            <button class="twOverrideBtn" data-player="${escapeHtml(nameKey)}" data-mode="block" style="font-size:10px; padding:1px 5px; cursor:pointer; background:#fdecea; border:1px solid #ef5350; border-radius:3px;">🔒</button>
            <button class="twOverrideBtn" data-player="${escapeHtml(nameKey)}" data-mode="clear" style="font-size:10px; padding:1px 5px; cursor:pointer; background:#eee; border:1px solid #bdbdbd; border-radius:3px;">↩️</button>
          </div>
        </div>

        <div style="margin-bottom:6px; font-size:11px; color:#333; line-height:1.4; background:#fff; padding:5px 8px; border:1px solid #ebd9b5; border-radius:3px;">
          📍 <b>Координаты деревень врага (${validVillages.length} шт.):</b><br>${coordsList}
        </div>

        <div style="display:flex; flex-direction:column; gap:4px;">
          ${allowedHtml}
        </div>
        ${blockedHtml}
      </div>`;

      tiersMap[tier.id].items.push(blockHtml);
    });

    let finalHtml = '';
    let tierOrder = ['tier_1', 'tier_2', 'tier_3', 'tier_4', 'tier_5'];
    let totalItems = pairedCount + unpairedCount;

    if (totalItems > 0) {
      finalHtml += `
        <div style="background:#f4e4bc; border:1px solid #c1a264; padding:5px 10px; margin-bottom:8px; border-radius:4px; font-size:11px; color:#5b3511;">
          Всего врагов в списке: <b>${totalItems}</b> (с деревнями: <b>${data.enemyPlayers.length}</b>) — можно атаковать: <b style="color:#1b5e20;">${pairedCount}</b>, нет пары: <b style="color:#555;">${unpairedCount}</b>
        </div>
      `;
    }

    tierOrder.forEach(tId => {
      if (tiersMap[tId] && tiersMap[tId].items.length > 0) {
        let t = tiersMap[tId];
        finalHtml += `
          <div style="background:${t.meta.bg}; border-left:4px solid ${t.meta.color}; padding:5px 10px; margin:8px 0 6px 0; font-weight:bold; color:${t.meta.color}; font-size:12px;">
            ${t.meta.title} — врагов: ${t.items.length}
          </div>
          ${t.items.join('')}
        `;
      }
    });

    if (totalItems === 0) {
      finalHtml = '<i>Нет данных для отображения по текущим фильтрам очков и дистанции.</i>';
    }

    $resBox.html(finalHtml);

    $resBox.find('.twOverrideBtn').off('click').on('click', function() {
      const pKey = $(this).attr('data-player');
      const mode = $(this).attr('data-mode');
      const map = loadOverrides();
      if (mode === 'clear') delete map[pKey];
      else map[pKey] = mode;
      saveOverrides(map);
      renderEnemyFirstBlocks();
    });
  }

  // Запуск сканирования
  $('#twStartScanBtn').click(async function(){
    saveStateToStorage();
    let enemyInput = $('#twEnemyInput').val().trim();
    let ownInput = $('#twOwnInput').val().trim();
    let maxDistVal = $('#twMaxDist').val().trim();
    let maxDist = maxDistVal !== "" ? parseFloat(maxDistVal) : null;

    if(!enemyInput || !ownInput) {
      alert('Заполните поле врагов и поле своих!');
      return;
    }

    let enemyQueries = enemyInput.split(',').map(s => s.trim().toLowerCase()).filter(s => s.length > 0);
    let ownQueries = ownInput.split(',').map(s => s.trim().toLowerCase()).filter(s => s.length > 0);
    let $resBox = $('#twScanResults');

    $resBox.html('🔄 Загрузка настроек мира и данных карты...');

    let mapBase = location.origin + '/map/';
    let sitterParam = typeof window.sitter_id !== 'undefined' && window.sitter_id ? `t=${window.sitter_id}&` : '';
    let villageParam = game_data.village ? `village=${game_data.village.id || game_data.village}&` : '';
    let baseGameUrl = `game.php?${sitterParam}${villageParam}`;

    $.when(
      $.get(mapBase + 'player.txt').catch(() => ({responseText: ''})),
      $.get(mapBase + 'village.txt').catch(() => ({responseText: ''})),
      $.get(mapBase + 'ally.txt').catch(() => ({responseText: ''})),
      $.get(baseGameUrl + 'screen=ally&mode=reservations').catch(() => ({responseText: ''})),
      $.ajax({ url: location.origin + '/interface.php?func=get_config', dataType: 'text' }).catch(() => '')
    ).done(function(playerRes, villageRes, allyRes, resRes, cfgRes){
      let pText = (Array.isArray(playerRes) ? playerRes[0] : playerRes) || '';
      let vText = (Array.isArray(villageRes) ? villageRes[0] : villageRes) || '';
      let aText = (Array.isArray(allyRes) ? allyRes[0] : allyRes) || '';
      let resHtml = (Array.isArray(resRes) ? resRes[0] : resRes) || '';
      let cfgXml = (Array.isArray(cfgRes) ? cfgRes[0] : cfgRes) || '';
      let worldCfg = parseWorldConfigXml(cfgXml);

      $('#twWorldConfigBar').html(
        `Настройки мира (<b>${escapeHtml(game_data.world)}</b>): соотношение <b>${worldCfg.ratio}:1</b>` +
        (worldCfg.ratioDays ? `, дней: <b>${worldCfg.ratioDays}</b>` : '') +
        (worldCfg.speed ? `, скорость: <b>${worldCfg.speed}</b>` : '') +
        (worldCfg.unitSpeed ? `, войск: <b>${worldCfg.unitSpeed}</b>` : '') +
        ` · Защита новичка/рестарт в дампе карты отсутствуют (используйте ✅/🔒/↩️ и «🔍 Проверить»).`
      );

      let reservationsMap = {};
      $(resHtml).find('tr[id^="reservation_"]').each(function(){
        let tds = $(this).find('td');
        if(tds.length >= 5) {
          let coordMatch = tds.eq(0).find('a').first().text().match(coordinateRegex);
          if(coordMatch) reservationsMap[coordMatch[0]] = true;
        }
      });

      let allyTagToId = {}, allyIdToTag = {};
      aText.split('\n').forEach(line => {
        if(!line.trim()) return;
        let parts = line.split(',');
        if(parts.length >= 3) {
          let allyId = parts[0].trim();
          let rawTag = decodeURIComponent(parts[2].replace(/\+/g, ' ')).trim();
          let cleanTag = rawTag.replace(/^\[|\]$/g, '').toLowerCase();
          allyTagToId[cleanTag] = allyId;
          allyTagToId[rawTag.toLowerCase()] = allyId;
          allyIdToTag[allyId] = rawTag;
        }
      });

      let enemyAllies = new Set(), enemyNames = new Set();
      enemyQueries.forEach(q => {
        let cleanQ = q.replace(/^\[|\]$/g, '');
        if(allyTagToId[cleanQ]) enemyAllies.add(allyTagToId[cleanQ]);
        else enemyNames.add(q);
      });

      let ownAllies = new Set(), ownNames = new Set();
      ownQueries.forEach(q => {
        let cleanQ = q.replace(/^\[|\]$/g, '');
        if(allyTagToId[cleanQ]) ownAllies.add(allyTagToId[cleanQ]);
        else ownNames.add(q);
      });

      let enemyPlayersMap = {}, ownPlayersMap = {};
      pText.split('\n').forEach(line => {
        if(!line.trim()) return;
        let parts = line.split(',');
        if(parts.length >= 5) {
          let pId = parts[0].trim();
          let pName = decodeURIComponent(parts[1].replace(/\+/g, ' '));
          let pAllyId = parts[2].trim();
          let pPoints = parseInt(parts[4].trim(), 10) || 0;
          let lowerName = pName.toLowerCase();
          let tag = allyIdToTag[pAllyId] || 'без племени';

          if(enemyAllies.has(pAllyId) || enemyNames.has(lowerName)) {
            enemyPlayersMap[pId] = { name: pName, allyTag: tag, points: pPoints, villages: [] };
          }
          if(ownAllies.has(pAllyId) || ownNames.has(lowerName)) {
            ownPlayersMap[pId] = { name: pName, allyTag: tag, points: pPoints, sampleX: 500, sampleY: 500 };
          }
        }
      });

      vText.split('\n').forEach(line => {
        if(!line.trim()) return;
        let parts = line.split(',');
        if(parts.length >= 6) {
          let vId = parts[0].trim();
          let vName = decodeURIComponent(parts[1].replace(/\+/g, ' '));
          let x = parseInt(parts[2], 10), y = parseInt(parts[3], 10);
          let pId = parts[4].trim();
          let coord = x + '|' + y;

          if(enemyPlayersMap[pId]) {
            let mapUrl = `${window.location.origin}/game.php?screen=map&x=${x}&y=${y}`;
            enemyPlayersMap[pId].villages.push({
              id: vId,
              name: vName,
              coord: coord,
              x: x,
              y: y,
              mapUrl: mapUrl,
              isReserved: !!reservationsMap[coord]
            });
          }
          if(ownPlayersMap[pId]) {
            ownPlayersMap[pId].sampleX = x;
            ownPlayersMap[pId].sampleY = y;
          }
        }
      });

      let ownList = Object.values(ownPlayersMap);
      let enemyList = Object.values(enemyPlayersMap).filter(ep => ep.villages.length > 0);

      window.twEnemyFirstData = {
        ownPlayers: ownList,
        enemyPlayers: enemyList,
        maxDist: maxDist,
        worldConfig: worldCfg
      };

      renderEnemyFirstBlocks();
    }).fail(function(){
      $resBox.html('<span style="color:red;">❌ Ошибка загрузки файлов с сервера игры!</span>');
    });
  });
})();
