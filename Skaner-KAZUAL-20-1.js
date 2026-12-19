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

  const version = 'v23.1 (Unpaired Enemies Included)';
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

        if (dir.includes('right')) { activeContainer.style.width = `${Math.max(550, globalResizingState.startWidth + dx)}px`; activeContainer.style.maxWidth = 'none'; }
        if (dir.includes('bottom')) { activeContainer.style.height = `${Math.max(450, globalResizingState.startHeight + dy)}px`; activeContainer.style.maxHeight = 'none'; }
        if (dir.includes('left')) {
          const newWidth = globalResizingState.startWidth - dx;
          if (newWidth >= 550) { activeContainer.style.width = `${newWidth}px`; activeContainer.style.left = `${globalResizingState.startLeft + dx}px`; activeContainer.style.maxWidth = 'none'; }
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

  let savedEnemy = localStorage.getItem(`tw_scanner_enemy_${game_data.world}`) || '';
  let savedOwn = localStorage.getItem(`tw_scanner_own_${game_data.world}`) || '';
  let savedMaxDist = localStorage.getItem(`tw_scanner_maxdist_${game_data.world}`) || '';
  let savedHideReservations = localStorage.getItem(`tw_scanner_hidereservations_${game_data.world}`) === 'true';
  let savedShowUnpaired = localStorage.getItem(`tw_scanner_showunpaired_${game_data.world}`) !== 'false';

  let savedRatioMode = localStorage.getItem(`tw_scanner_ratiomode_${game_data.world}`) || '20_1';
  let savedCustomRatio = localStorage.getItem(`tw_scanner_customratio_${game_data.world}`) || '20';
  let savedCasualPct = localStorage.getItem(`tw_scanner_casualpct_${game_data.world}`) || '20';

  function formatPoints(num) {
    return Number(num || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function getAttackWindowRange(points, mode, customRatioVal, casualPctVal) {
    points = Number(points) || 0;
    if (mode === 'off') return { min: 0, max: Infinity };
    if (mode === '20_1') return { min: Math.ceil(points / 20), max: points * 20 };
    if (mode === 'custom_ratio') {
      const f = parseFloat(customRatioVal) || 20;
      return { min: Math.ceil(points / f), max: points * f };
    }
    if (mode === 'casual') {
      const pct = (parseFloat(casualPctVal) || 20) / 100;
      return { min: Math.ceil(points * (1 - pct)), max: Math.floor(points * (1 + pct)) };
    }
    return { min: 0, max: Infinity };
  }

  function canAttackByRatio(ownPoints, enemyPoints, mode, customRatioVal, casualPctVal) {
    if (mode === 'off') return true;
    ownPoints = Number(ownPoints) || 0;
    enemyPoints = Number(enemyPoints) || 0;
    if (ownPoints <= 0 || enemyPoints <= 0) return false;
    const range = getAttackWindowRange(ownPoints, mode, customRatioVal, casualPctVal);
    return enemyPoints >= range.min && enemyPoints <= range.max;
  }

  function getPointsTier(points) {
    if (points >= 500000) return { id: 'tier_1', title: '🔥 ТОП-лига врагов (500 000+ очк.)', color: '#7d0f0f', bg: '#fdecea' };
    if (points >= 150000) return { id: 'tier_2', title: '⚔️ Высшая лига врагов (150 000 – 500 000 очк.)', color: '#8c4a00', bg: '#fff4e5' };
    if (points >= 50000)  return { id: 'tier_3', title: '🛡️ Средняя лига врагов (50 000 – 150 000 очк.)', color: '#1b5e20', bg: '#e8f5e9' };
    if (points >= 15000)  return { id: 'tier_4', title: '🌱 Малая лига врагов (15 000 – 50 000 очк.)', color: '#0d47a1', bg: '#e3f2fd' };
    return { id: 'tier_5', title: '🐣 Стартовая лига врагов (до 15 000 очк.)', color: '#4a148c', bg: '#f3e5f5' };
  }

  let panelHtml = `
  <div id="twAdvancedScannerWin" style="position:fixed; top:35px; left:50px; z-index:99999; background:#f4e4bc; border:2px solid #7d510f; width:960px; height:850px; box-shadow:0 0 15px rgba(0,0,0,0.5); display:flex; flex-direction:column; border-radius:6px; font-family:Verdana; font-size:11px;">
      <div class="resize-handle resize-top" style="position:absolute; top:-8px; left:0; right:0; height:16px; cursor:n-resize; z-index:999999;"></div>
      <div class="resize-handle resize-bottom" style="position:absolute; bottom:-8px; left:0; right:0; height:16px; cursor:s-resize; z-index:999999;"></div>
      <div class="resize-handle resize-left" style="position:absolute; top:0; bottom:0; left:-8px; width:16px; cursor:w-resize; z-index:999999;"></div>
      <div class="resize-handle resize-right" style="position:absolute; top:0; bottom:0; right:-8px; width:16px; cursor:e-resize; z-index:999999;"></div>

      <div id="twScannerHeader" style="background:linear-gradient(to bottom, #f4e4bc 0%, #e3c696 100%); border-bottom:1px solid #7d510f; padding:8px 10px; display:flex; justify-content:space-between; align-items:center; cursor:move; user-select:none; flex-shrink:0;">
          <h3 style="margin:0; color:#5b3511; font-size:14px;">🎯 Враг сверху → Деревни → Список наших игроков <small style="font-size:10px; color:darkblue">(${version})</small></h3>
          <button class="btn btn-default" onclick="$('#twAdvancedScannerWin').remove();" style="padding:2px 6px; font-weight:bold; background:#d9534f; color:#fff; border:1px solid #b52b27; cursor:pointer;">✕</button>
      </div>

      <div style="padding:10px; flex-grow:1; overflow:hidden; display:flex; flex-direction:column; gap:8px;">
          <!-- Панель соотношения очков -->
          <div style="background:#e9f5e9; border:1px solid #81c784; padding:6px 10px; border-radius:4px; display:flex; gap:12px; align-items:center; flex-wrap:wrap; justify-content:space-between; flex-shrink:0;">
              <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
                  <b style="color:#1b5e20;">⚖️ Соотношение очков:</b>
                  <select id="twRatioMode" style="padding:2px 6px; font-weight:bold;">
                      <option value="20_1" ${savedRatioMode === '20_1' ? 'selected' : ''}>20 к 1 (Стандарт)</option>
                      <option value="casual" ${savedRatioMode === 'casual' ? 'selected' : ''}>Казуал (±% от очков)</option>
                      <option value="custom_ratio" ${savedRatioMode === 'custom_ratio' ? 'selected' : ''}>Свой коэфф. (X к 1)</option>
                      <option value="off" ${savedRatioMode === 'off' ? 'selected' : ''}>Без лимита</option>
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
              </div>
              <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap;">
                  <label style="cursor:pointer; color:#5b3511; font-weight:bold;"><input type="checkbox" id="twShowUnpaired" ${savedShowUnpaired?'checked':''}> Показывать «нет пары»</label>
                  <label style="cursor:pointer; color:#b71c1c; font-weight:bold;"><input type="checkbox" id="twHideReservations" ${savedHideReservations?'checked':''}> Убирать забронированные деревни</label>
              </div>
          </div>

          <!-- Поля ввода племён/игроков -->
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

          <!-- Кнопка запуска -->
          <button id="twStartScanBtn" style="background:#7d0f0f; color:#fff; border:1px solid #4a0606; padding:8px; cursor:pointer; font-weight:bold; font-size:12px; flex-shrink:0;">🚀 Построить список по врагам</button>

          <!-- Область результатов -->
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
    localStorage.setItem(`tw_scanner_ratiomode_${game_data.world}`, $('#twRatioMode').val());
    localStorage.setItem(`tw_scanner_customratio_${game_data.world}`, $('#twCustomRatio').val());
    localStorage.setItem(`tw_scanner_casualpct_${game_data.world}`, $('#twCasualPct').val());
  }

  $('#twAdvancedScannerWin input, #twAdvancedScannerWin select').on('input change', function() {
    saveStateToStorage();
    let id = $(this).attr('id');
    if ((id === 'twHideReservations' || id === 'twShowUnpaired') && window.twEnemyFirstData) {
      renderEnemyFirstBlocks();
    }
  });

  // Рендер блоков по врагам
  function renderEnemyFirstBlocks() {
    let data = window.twEnemyFirstData;
    let $resBox = $('#twScanResults');
    if (!data) return;

    let hideReservations = $('#twHideReservations').is(':checked');
    let showUnpaired = $('#twShowUnpaired').is(':checked');
    let ratioMode = $('#twRatioMode').val();
    let customRatioVal = $('#twCustomRatio').val();
    let casualPctVal = $('#twCasualPct').val();

    let tiersMap = {};
    let pairedCount = 0;
    let unpairedCount = 0;

    data.enemyPlayers.forEach(ep => {
      let validVillages = ep.villages.filter(ev => {
        if (hideReservations && ev.isReserved) return false;
        return true;
      });

      if (validVillages.length === 0) return;

      let validAttackers = [];
      let ratioMatchedCount = 0;

      data.ownPlayers.forEach(op => {
        if (!canAttackByRatio(op.points, ep.points, ratioMode, customRatioVal, casualPctVal)) return;
        ratioMatchedCount++;

        let minD = Infinity;
        validVillages.forEach(v => {
          let dist = Math.sqrt(Math.pow(v.x - op.sampleX, 2) + Math.pow(v.y - op.sampleY, 2));
          if (dist < minD) minD = dist;
        });

        if (data.maxDist !== null && minD > data.maxDist) return;

        validAttackers.push({
          ownName: op.name,
          allyTag: op.allyTag,
          points: op.points,
          minDist: minD
        });
      });

      let hasPair = validAttackers.length > 0;
      if (!hasPair && !showUnpaired) return;

      if (hasPair) pairedCount++;
      else unpairedCount++;

      validAttackers.sort((a, b) => a.minDist - b.minDist);

      let tier = getPointsTier(ep.points);
      if (!tiersMap[tier.id]) tiersMap[tier.id] = { meta: tier, items: [] };

      let winRange = getAttackWindowRange(ep.points, ratioMode, customRatioVal, casualPctVal);
      let rangeText = ratioMode === 'off' ? 'Без ограничений' : `${formatPoints(winRange.min)} — ${formatPoints(winRange.max)} очк.`;

      let coordsList = validVillages.map(v => `<a href="${v.mapUrl}" target="_blank" style="color:#0d47a1; text-decoration:underline; font-weight:bold;">${v.coord}</a>`).join(', ');

      let attackersSectionHtml = '';
      if (hasPair) {
        let attackersListHtml = validAttackers.map((atk, i) => `
          <div style="background:#fff; border:1px solid #ebd9b5; padding:4px 8px; border-radius:3px; display:flex; justify-content:space-between; align-items:center;">
            <span><b>${i + 1}. Наш игрок:</b> ${atk.ownName} <span style="color:#666;">[${atk.allyTag}]</span> — <span style="color:#1b5e20; font-weight:bold;">${formatPoints(atk.points)} очк.</span></span>
            <span style="font-size:10px; color:#555;">Мин. дистанция: <b>${atk.minDist.toFixed(1)} п.</b></span>
          </div>
        `).join('');

        attackersSectionHtml = `
          <div style="font-weight:bold; color:#5b3511; margin-bottom:4px; font-size:11px;">⚔️ Список наших игроков, которые могут его атаковать (${validAttackers.length}):</div>
          <div style="display:flex; flex-direction:column; gap:4px;">
            ${attackersListHtml}
          </div>
        `;
      } else {
        let reasonText = ratioMatchedCount === 0
          ? 'никто из списка своих не попадает в окно очков'
          : `по очкам подходят (${ratioMatchedCount}), но все дальше лимита дистанции`;
        attackersSectionHtml = `
          <div style="background:#f5f5f5; border:1px dashed #999; color:#555; padding:6px 8px; border-radius:3px; font-size:11px;">
            <b>нет пары</b> <span style="color:#777;">(${reasonText})</span>
          </div>
        `;
      }

      let blockHtml = `
      <div style="border:1px solid ${hasPair ? '#c1a264' : '#c7c7c7'}; background:${hasPair ? '#fffcf2' : '#fafafa'}; border-radius:5px; margin-bottom:8px; padding:8px;">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e3c696; padding-bottom:4px; margin-bottom:6px; gap:6px; flex-wrap:wrap;">
          <div>
            <b style="font-size:12px; color:#7d0f0f;">🎯 Враг: ${ep.name}</b> <span style="color:#666;">[${ep.allyTag}]</span> — <span style="color:#000; font-weight:bold;">${formatPoints(ep.points)} очк.</span>
            ${!hasPair ? '<span style="margin-left:6px; background:#eee; color:#444; border:1px solid #bbb; border-radius:3px; padding:1px 6px; font-size:10px; font-weight:bold;">нет пары</span>' : ''}
          </div>
          <span style="font-size:10px; background:#f4e4bc; padding:2px 6px; border-radius:3px; border:1px solid #d8c29d;">
            🎯 Доступное окно очков: <b>${rangeText}</b>
          </span>
        </div>

        <div style="margin-bottom:6px; font-size:11px; color:#333; line-height:1.4; background:#fff; padding:5px 8px; border:1px solid #ebd9b5; border-radius:3px;">
          📍 <b>Координаты деревень врага (${validVillages.length} шт.):</b><br>${coordsList}
        </div>

        ${attackersSectionHtml}
      </div>`;

      tiersMap[tier.id].items.push(blockHtml);
    });

    let finalHtml = '';
    let tierOrder = ['tier_1', 'tier_2', 'tier_3', 'tier_4', 'tier_5'];
    let totalItems = pairedCount + unpairedCount;

    if (totalItems > 0) {
      finalHtml += `
        <div style="background:#f4e4bc; border:1px solid #c1a264; padding:5px 10px; margin-bottom:8px; border-radius:4px; font-size:11px; color:#5b3511;">
          Всего врагов в списке: <b>${totalItems}</b> (из загруженных с деревнями: <b>${data.enemyPlayers.length}</b>) — с парой: <b style="color:#1b5e20;">${pairedCount}</b>, без пары: <b style="color:#555;">${unpairedCount}</b>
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
    
    $resBox.html('🔄 Загрузка данных карты и построение списков...');

    let mapBase = location.origin + '/map/';
    let sitterParam = typeof window.sitter_id !== 'undefined' && window.sitter_id ? `t=${window.sitter_id}&` : '';
    let villageParam = game_data.village ? `village=${game_data.village}&` : '';
    let baseGameUrl = `game.php?${sitterParam}${villageParam}`;

    $.when(
      $.get(mapBase + 'player.txt').catch(() => ({responseText: ''})),
      $.get(mapBase + 'village.txt').catch(() => ({responseText: ''})),
      $.get(mapBase + 'ally.txt').catch(() => ({responseText: ''})),
      $.get(baseGameUrl + 'screen=ally&mode=reservations').catch(() => ({responseText: ''}))
    ).done(function(playerRes, villageRes, allyRes, resRes){
      let pText = playerRes[0] || '';
      let vText = villageRes[0] || '';
      let aText = allyRes[0] || '';
      let resHtml = resRes[0] || '';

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
        if(parts.length >= 5) {
          let vName = decodeURIComponent(parts[1].replace(/\+/g, ' '));
          let x = parseInt(parts[2], 10), y = parseInt(parts[3], 10);
          let pId = parts[4].trim();
          let coord = x + '|' + y;

          if(enemyPlayersMap[pId]) {
            let mapUrl = `${window.location.origin}/game.php?screen=map&x=${x}&y=${y}`;
            enemyPlayersMap[pId].villages.push({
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
        maxDist: maxDist
      };

      renderEnemyFirstBlocks();
    }).fail(function(){
      $resBox.html('<span style="color:red;">❌ Ошибка загрузки файлов с сервера игры!</span>');
    });
  });
})();
