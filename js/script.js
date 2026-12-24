/* ==========================================================================
   ЛОНГРИД «МОЙ ДОМ — МОЯ КРЕПОСТЬ»
   Единый скрипт интерактивности, слоёв и анимаций (js/script.js)
   Зависимости: нет (чистый Vanilla JS, работает локально и на хостинге)
   ========================================================================== */

(function () {
  'use strict';

  var prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function lerp(start, end, t) {
    return start + (end - start) * clamp(t, 0, 1);
  }

  function mapRange(value, inMin, inMax) {
    if (inMax === inMin) return 0;
    return clamp((value - inMin) / (inMax - inMin), 0, 1);
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTopbarAndProgress();
    initTocDrawer();
    initDoubtQuestionMark();
    initScrollReveal();
    initTildaScenes();
    initParallaxStages();
    initStatBars();
    initCountrySwitchers();

    /* Интерактивные модули отдельных глав */
    initChapter1Compare();
    initChapter2Layers();
    initChapter3Widget();
    initChapter4Widgets();
    initChapter5Stigma();
    initChapter6Loop();
    initChapter7Order();
    initChapter8Ecosystem();
    initChapter9Helpers();
    initChapter10Fortress();
  });

  /* ==================== 1. ФИКСИРОВАННАЯ ШАПКА, ПРОГРЕСС И ТЕКУЩАЯ ГЛАВА ==================== */
  function initTopbarAndProgress() {
    var topbar = document.getElementById('globalTopbar');
    var progressBar = document.getElementById('readingProgress');
    var chapterLabelEl = document.getElementById('topbarChapter');
    var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc-list__link'));
    var chapters = Array.prototype.slice.call(document.querySelectorAll('section[id^="chapter-"]'));

    function updateProgress() {
      var scrollTop = window.scrollY || window.pageYOffset || 0;
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = docHeight > 0 ? clamp(scrollTop / docHeight, 0, 1) : 0;

      if (progressBar) {
        progressBar.style.width = (ratio * 100).toFixed(2) + '%';
      }

      if (topbar) {
        topbar.classList.toggle('is-scrolled', scrollTop > 24);
      }
    }

    function setActiveChapter(section) {
      if (!section) {
        if (chapterLabelEl) chapterLabelEl.textContent = '';
        tocLinks.forEach(function (link) {
          link.classList.remove('is-active');
        });
        return;
      }

      var id = section.getAttribute('id');
      var customLabel = section.getAttribute('data-chapter-label');

      if (!customLabel) {
        var heading = section.querySelector('h2');
        customLabel = heading ? heading.textContent.trim() : '';
      }

      if (chapterLabelEl) {
        chapterLabelEl.textContent = customLabel;
      }

      tocLinks.forEach(function (link) {
        var isCurrent = link.getAttribute('href') === '#' + id;
        link.classList.toggle('is-active', isCurrent);
      });
    }

    /* Определение текущей главы при прокрутке */
    function detectCurrentChapter() {
      var markerY = window.innerHeight * 0.35;
      var current = null;

      for (var i = 0; i < chapters.length; i++) {
        var rect = chapters[i].getBoundingClientRect();
        if (rect.top <= markerY && rect.bottom > 100) {
          current = chapters[i];
        }
      }

      setActiveChapter(current);
    }

    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        updateProgress();
        detectCurrentChapter();
        ticking = false;
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    updateProgress();
    detectCurrentChapter();
  }

  /* ==================== 2. ВЫДВИЖНАЯ ПЛАШКА «СОДЕРЖАНИЕ» ==================== */
  function initTocDrawer() {
    var tocPanel = document.getElementById('tocPanel');
    var tocBackdrop = document.getElementById('tocBackdrop');
    var tocCloseBtn = document.getElementById('tocCloseBtn');
    var openTriggers = document.querySelectorAll('#tocOpenBtn, [data-toc-open]');
    var tocLinks = document.querySelectorAll('.toc-list__link');
    var lastFocused = null;

    if (!tocPanel || !tocBackdrop) return;

    function openToc(triggerEl) {
      lastFocused = triggerEl || document.activeElement;
      tocPanel.classList.add('is-open');
      tocBackdrop.classList.add('is-open');
      document.body.classList.add('toc-open');
      tocPanel.setAttribute('aria-hidden', 'false');
      tocBackdrop.setAttribute('aria-hidden', 'false');

      openTriggers.forEach(function (btn) {
        if (btn.hasAttribute('aria-expanded')) {
          btn.setAttribute('aria-expanded', 'true');
        }
      });

      if (tocCloseBtn) {
        tocCloseBtn.focus();
      }
    }

    function closeToc(restoreFocus) {
      tocPanel.classList.remove('is-open');
      tocBackdrop.classList.remove('is-open');
      document.body.classList.remove('toc-open');
      tocPanel.setAttribute('aria-hidden', 'true');
      tocBackdrop.setAttribute('aria-hidden', 'true');

      openTriggers.forEach(function (btn) {
        if (btn.hasAttribute('aria-expanded')) {
          btn.setAttribute('aria-expanded', 'false');
        }
      });

      if (restoreFocus && lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    }

    openTriggers.forEach(function (btn) {
      btn.addEventListener('click', function () {
        openToc(btn);
      });
    });

    if (tocCloseBtn) {
      tocCloseBtn.addEventListener('click', function () {
        closeToc(true);
      });
    }

    tocBackdrop.addEventListener('click', function () {
      closeToc(true);
    });

    tocLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        closeToc(false);
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && tocPanel.classList.contains('is-open')) {
        closeToc(true);
      }
    });
  }

  /* ==================== 3. ПЛАВНО ВЫЕЗЖАЮЩИЙ «?» РЯДОМ С НАЗВАНИЕМ ==================== */
  function initDoubtQuestionMark() {
    var topbar = document.getElementById('globalTopbar');
    var qmark = document.getElementById('topbarQmark');
    var triggers = document.querySelectorAll('[data-doubt-trigger]');

    if (!topbar || !qmark || !triggers.length) return;

    var activeTriggers = new Set();

    function syncDoubtState() {
      var shouldShow = activeTriggers.size > 0;
      topbar.classList.toggle('is-doubt', shouldShow);
      qmark.classList.toggle('is-visible', shouldShow);
    }

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              activeTriggers.add(entry.target);
            } else {
              activeTriggers.delete(entry.target);
            }
          });
          syncDoubtState();
        },
        {
          rootMargin: '-18% 0px -22% 0px',
          threshold: 0.05
        }
      );

      triggers.forEach(function (el) {
        observer.observe(el);
      });
    }
  }

  /* ==================== 4. ПЛАВНОЕ ПОЯВЛЕНИЕ БЛОКОВ ПРИ СКРОЛЛЕ ==================== */
  function initScrollReveal() {
    var items = document.querySelectorAll('[data-reveal], .ch1-reveal, #ch1PhotoStage, [data-parallax-stage]');
    if (!items.length) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );

    items.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* ==================== 5. TILDA-СЦЕНЫ (ФОТО → ПОЛНЫЙ ЭКРАН → ИСЧЕЗНОВЕНИЕ → ТЕКСТ) ==================== */
  function initTildaScenes() {
    var scenes = Array.prototype.slice.call(document.querySelectorAll('[data-tilda-scene]'));
    if (!scenes.length || prefersReducedMotion) return;

    var ticking = false;

    function updateScenes() {
      var vh = window.innerHeight || 1;

      scenes.forEach(function (scene) {
        var rect = scene.getBoundingClientRect();
        var travel = scene.offsetHeight - vh;
        if (travel <= 0) return;

        /* Прогресс от 0 (вход в сцену) до 1 (конец sticky-участка) */
        var p = clamp(-rect.top / travel, 0, 1);

        var media = scene.querySelector('[data-tilda-media]');
        var header = scene.querySelector('[data-tilda-header]');
        var lead = scene.querySelector('[data-tilda-lead]');

        /* Фаза 1 (0.00 -> 0.40): фото раскрывается из рамки во весь экран */
        var expandT = mapRange(p, 0, 0.4);
        /* Фаза 2 (0.42 -> 0.60): заголовок плавно уходит вверх */
        var headerOutT = mapRange(p, 0.42, 0.6);
        /* Фаза 3 (0.52 -> 0.88): фото растворяется, появляется текстовый слой */
        var photoFadeT = mapRange(p, 0.52, 0.88);
        var leadInT = mapRange(p, 0.58, 0.86);

        var scale = lerp(0.76, 1.0, expandT) + lerp(0, 0.06, photoFadeT);
        var radius = lerp(18, 0, expandT);
        var mediaOpacity = lerp(1, 0, photoFadeT);

        var headerOpacity = lerp(1, 0, headerOutT);
        var headerY = lerp(0, -34, headerOutT);

        var leadOpacity = lerp(0, 1, leadInT);
        var leadY = lerp(38, 0, leadInT);

        if (media) {
          media.style.setProperty('--media-scale', scale.toFixed(4));
          media.style.setProperty('--media-radius', radius.toFixed(1) + 'px');
          media.style.setProperty('--media-opacity', mediaOpacity.toFixed(3));
        }

        if (header) {
          header.style.setProperty('--header-opacity', headerOpacity.toFixed(3));
          header.style.setProperty('--header-y', headerY.toFixed(1) + 'px');
        }

        if (lead) {
          lead.style.setProperty('--lead-opacity', leadOpacity.toFixed(3));
          lead.style.setProperty('--lead-y', leadY.toFixed(1) + 'px');
        }
      });

      ticking = false;
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(updateScenes);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    updateScenes();
  }

  /* ==================== 6. МНОГОСЛОЙНЫЙ ПАРАЛЛАКС ФОТОСЦЕН ==================== */
  function initParallaxStages() {
    var stages = Array.prototype.slice.call(
      document.querySelectorAll('#ch1PhotoStage, [data-parallax-stage]')
    );
    if (!stages.length || prefersReducedMotion) return;

    var ticking = false;

    function updateParallax() {
      var viewportCenter = window.innerHeight / 2;

      stages.forEach(function (stage) {
        var rect = stage.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > window.innerHeight + 120) return;

        var stageCenter = rect.top + rect.height / 2;
        var delta = clamp(stageCenter - viewportCenter, -260, 260);
        var layers = stage.querySelectorAll('[data-parallax]');

        layers.forEach(function (layer) {
          var speed = parseFloat(layer.getAttribute('data-parallax')) || 0;
          layer.style.transform = 'translate3d(0, ' + (delta * speed).toFixed(1) + 'px, 0)';
        });
      });

      ticking = false;
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(updateParallax);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    updateParallax();
  }

  /* ==================== 7. СХЕМЫ СТАТИСТИКИ (АНИМАЦИЯ ШКАЛ + ПОВТОР ПРИ HOVER) ==================== */
  function replayStatBox(box) {
    if (!box) return;
    box.classList.remove('is-active');
    void box.offsetWidth;
    box.classList.add('is-active');
  }

  function initStatBars() {
    var statBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-stat-bars]'));
    if (!statBoxes.length) return;

    /* Проставляем CSS-переменную ширины из data-w, чтобы работали любые значения */
    statBoxes.forEach(function (box) {
      var fills = box.querySelectorAll('.stat-item__fill[data-w]');
      fills.forEach(function (fill) {
        var w = fill.getAttribute('data-w');
        if (w !== null) {
          fill.style.setProperty('--target-w', w + '%');
        }
      });

      /* Повтор анимации при наведении — как в референсе lr3-stats */
      box.addEventListener('mouseenter', function () {
        if (!prefersReducedMotion) {
          replayStatBox(box);
        }
      });
    });

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      statBoxes.forEach(function (box) {
        box.classList.add('is-active');
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-active');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 }
    );

    statBoxes.forEach(function (box) {
      observer.observe(box);
    });
  }

  /* ==================== 8. ПЕРЕКЛЮЧАТЕЛИ СТРАН «КАЗАХСТАН / РОССИЯ» (ГЛАВЫ 7 И 9) ==================== */
  function initCountrySwitchers() {
    var widgets = document.querySelectorAll('[data-country-switch]');
    if (!widgets.length) return;

    widgets.forEach(function (widget) {
      var tabs = widget.querySelectorAll('[data-country-tab]');
      var panels = widget.querySelectorAll('[data-country-panel]');

      tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
          var targetCountry = tab.getAttribute('data-country-tab');

          tabs.forEach(function (t) {
            var active = t === tab;
            t.classList.toggle('is-active', active);
            t.setAttribute('aria-selected', String(active));
          });

          panels.forEach(function (panel) {
            var match = panel.getAttribute('data-country-panel') === targetCountry;
            panel.classList.toggle('is-active', match);
            panel.hidden = !match;

            if (match) {
              var innerStatBoxes = panel.querySelectorAll('[data-stat-bars]');
              innerStatBoxes.forEach(function (box) {
                replayStatBox(box);
              });
            }
          });
        });
      });
    });
  }

  /* ==================== 9. ГЛАВА 1: ИНТЕРАКТИВНАЯ ШТОРКА «ДВА СЛОЯ» ==================== */
  function initChapter1Compare() {
    var compare = document.getElementById('ch1Compare');
    var range = document.getElementById('ch1CompareRange');
    var presetBtns = document.querySelectorAll('#chapter-1 .ch1-mode-btn');

    if (!compare || !range) return;

    function setSplit(val) {
      var num = clamp(Number(val), 0, 100);
      compare.style.setProperty('--split', num + '%');
      range.value = String(num);

      presetBtns.forEach(function (btn) {
        var target = Number(btn.getAttribute('data-preset'));
        var isActive = (target > 50 && num >= 50) || (target <= 50 && num < 50);
        btn.classList.toggle('is-active', isActive);
      });
    }

    range.addEventListener('input', function (event) {
      setSplit(event.target.value);
    });

    presetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var start = Number(range.value);
        var end = Number(btn.getAttribute('data-preset'));

        if (prefersReducedMotion) {
          setSplit(end);
          return;
        }

        var duration = 420;
        var startTime = null;

        function animate(ts) {
          if (!startTime) startTime = ts;
          var progress = clamp((ts - startTime) / duration, 0, 1);
          var eased = 1 - Math.pow(1 - progress, 3);
          setSplit(start + (end - start) * eased);
          if (progress < 1) {
            window.requestAnimationFrame(animate);
          }
        }

        window.requestAnimationFrame(animate);
      });
    });
  }

  /* ==================== 10. ГЛАВА 2: СХЕМА «СЛОИ НАСИЛИЯ» И ПЕРЕСЕЧЕНИЕ ==================== */
  function initChapter2Layers() {
    var widget = document.querySelector('[data-layers-widget]');
    if (!widget) return;

    var tabs = widget.querySelectorAll('[data-layer-tab]');
    var panels = widget.querySelectorAll('[data-layer-panel]');
    var combinedPanel = widget.querySelector('[data-layer-combined]');
    var combineBtn = widget.querySelector('[data-combine-toggle]');

    function showSingleLayer(layerKey) {
      widget.classList.remove('is-combined');
      if (combineBtn) {
        combineBtn.setAttribute('aria-pressed', 'false');
        combineBtn.textContent = 'Показать пересечение форм';
      }
      if (combinedPanel) {
        combinedPanel.hidden = true;
      }

      tabs.forEach(function (tab) {
        var active = tab.getAttribute('data-layer-tab') === layerKey;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
      });

      panels.forEach(function (panel) {
        var active = panel.getAttribute('data-layer-panel') === layerKey;
        panel.classList.toggle('is-active', active);
        panel.hidden = !active;
      });
    }

    function showCombined() {
      widget.classList.add('is-combined');
      if (combineBtn) {
        combineBtn.setAttribute('aria-pressed', 'true');
        combineBtn.textContent = 'Разделить слои обратно';
      }

      tabs.forEach(function (tab) {
        tab.classList.remove('is-active');
        tab.setAttribute('aria-selected', 'false');
      });

      panels.forEach(function (panel) {
        panel.classList.remove('is-active');
        panel.hidden = true;
      });

      if (combinedPanel) {
        combinedPanel.hidden = false;
      }
    }

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        showSingleLayer(tab.getAttribute('data-layer-tab'));
      });
    });

    if (combineBtn) {
      combineBtn.addEventListener('click', function () {
        if (widget.classList.contains('is-combined')) {
          showSingleLayer('physical');
        } else {
          showCombined();
        }
      });
    }
  }

  /* ==================== 11. ГЛАВА 3: ВКЛАДКИ ПРИЧИН И ЗАМКНУТЫЙ ЦИКЛ ==================== */
  function initChapter3Widget() {
    var widget = document.querySelector('[data-ch3-widget]');
    if (!widget) return;

    var tabs = widget.querySelectorAll('[data-ch3-tab]');
    var panels = widget.querySelectorAll('[data-ch3-panel]');

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var target = tab.getAttribute('data-ch3-tab');
        tabs.forEach(function (t) {
          var active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', String(active));
        });
        panels.forEach(function (p) {
          var active = p.getAttribute('data-ch3-panel') === target;
          p.classList.toggle('is-active', active);
          p.hidden = !active;
        });
      });
    });

    var cycleSteps = widget.querySelectorAll('[data-cycle-step]');
    var cycleOutput = widget.querySelector('[data-cycle-output]');
    var cycleCopy = {
      '1': 'Происходит вспышка физической, психологической или иной агрессии. Пострадавший оказывается в страхе, растерянности и эмоциональном истощении.',
      '2': 'После эпизода насилия агрессор может просить прощения, обещать исправиться и ссылаться на внешние обстоятельства — это порождает жалость и сомнения.',
      '3': 'Поведение партнёра на время меняется в лучшую сторону. Кажется, что кризис позади и прежние отношения ещё можно вернуть.',
      '4': 'Надежда на изменения удерживает человека от ухода — пока напряжение не нарастает снова и цикл не повторяется.'
    };

    cycleSteps.forEach(function (step) {
      step.addEventListener('click', function () {
        var key = step.getAttribute('data-cycle-step');
        cycleSteps.forEach(function (s) {
          s.classList.toggle('is-active', s === step);
        });
        if (cycleOutput && cycleCopy[key]) {
          cycleOutput.textContent = cycleCopy[key];
        }
      });
    });
  }

  /* ==================== 12. ГЛАВА 4: КОНТРАСТ ОПЫТА И ЦЕПОЧКА ЭТАПОВ ==================== */
  function initChapter4Widgets() {
    var contrast = document.querySelector('[data-ch4-contrast]');
    if (contrast) {
      var tabs = contrast.querySelectorAll('[data-contrast-tab]');
      var panels = contrast.querySelectorAll('[data-contrast-panel]');

      function animateMeter(panel) {
        if (!panel) return;
        var fill = panel.querySelector('.ch4-meter__fill');
        if (!fill) return;
        var targetWidth = fill.getAttribute('data-meter-width') || '0';
        fill.style.width = '0%';
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(function () {
            fill.style.width = targetWidth + '%';
          });
        });
      }

      /* Первичный запуск индикатора, когда блок попадает на экран */
      if ('IntersectionObserver' in window) {
        var meterObs = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) {
                animateMeter(contrast.querySelector('.ch4-case.is-active'));
                meterObs.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.25 }
        );
        meterObs.observe(contrast);
      } else {
        animateMeter(contrast.querySelector('.ch4-case.is-active'));
      }

      tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
          var target = tab.getAttribute('data-contrast-tab');
          tabs.forEach(function (t) {
            var active = t === tab;
            t.classList.toggle('is-active', active);
            t.setAttribute('aria-selected', String(active));
          });
          panels.forEach(function (panel) {
            var active = panel.getAttribute('data-contrast-panel') === target;
            panel.classList.toggle('is-active', active);
            panel.hidden = !active;
            if (active) {
              animateMeter(panel);
            }
          });
        });
      });
    }

    var pipeline = document.querySelector('[data-ch4-pipeline]');
    if (pipeline) {
      var nodes = pipeline.querySelectorAll('[data-pipe-step]');
      var output = pipeline.querySelector('[data-pipe-output]');
      var stages = [
        {
          title: 'Своевременная реакция и реальная защита',
          text: 'Формального обещания помочь недостаточно, особенно если человек уже сталкивался с безрезультатными вызовами. Важно, чтобы первые действия обеспечивали фактическую безопасность.'
        },
        {
          title: 'Бережный подход с учётом возраста ребёнка',
          text: 'Повторные допросы, давление и недоверие взрослых усиливают травматизацию. Спокойное общение и игровой формат помогают ребёнку не переживать страх заново.'
        },
        {
          title: 'Профессионализм на каждом этапе разбирательства',
          text: 'Трудности могут возникать на любом отрезке — от первого заявления до суда. Профессиональная подготовка и уважительное отношение к пострадавшему возвращают доверие к системе.'
        }
      ];

      nodes.forEach(function (node) {
        node.addEventListener('click', function () {
          var idx = Number(node.getAttribute('data-pipe-step'));
          nodes.forEach(function (n) {
            var active = n === node;
            n.classList.toggle('is-active', active);
            n.setAttribute('aria-selected', String(active));
          });
          if (output && stages[idx]) {
            output.innerHTML =
              '<h4 class="ch4-pipeline__card-title">' +
              stages[idx].title +
              '</h4>' +
              '<p class="ch4-pipeline__card-text">' +
              stages[idx].text +
              '</p>';
          }
        });
      });
    }
  }

  /* ==================== 13. ГЛАВА 5: КАРТОЧКИ СТЕРЕОТИПОВ СО СДВИГОМ СЛОЁВ ==================== */
  function initChapter5Stigma() {
    var widget = document.querySelector('[data-stigma-widget]');
    if (!widget) return;

    var cards = Array.prototype.slice.call(widget.querySelectorAll('[data-stigma-card]'));
    var toggleAllBtn = widget.querySelector('[data-stigma-toggle-all]');

    function syncAllButton() {
      if (!toggleAllBtn) return;
      var allFlipped = cards.every(function (card) {
        return card.classList.contains('is-flipped');
      });
      toggleAllBtn.setAttribute('aria-pressed', String(allFlipped));
      toggleAllBtn.textContent = allFlipped ? 'Свернуть все слои' : 'Раскрыть все слои';
    }

    cards.forEach(function (card) {
      card.addEventListener('click', function () {
        var flipped = card.classList.toggle('is-flipped');
        card.setAttribute('aria-pressed', String(flipped));
        syncAllButton();
      });
    });

    if (toggleAllBtn) {
      toggleAllBtn.addEventListener('click', function () {
        var shouldFlip = toggleAllBtn.getAttribute('aria-pressed') !== 'true';
        cards.forEach(function (card) {
          card.classList.toggle('is-flipped', shouldFlip);
          card.setAttribute('aria-pressed', String(shouldFlip));
        });
        syncAllButton();
      });
    }
  }

  /* ==================== 14. ГЛАВА 6: СХЕМА «ЗАМКНУТЫЙ КРУГ» ПОСЛЕ ПЕРЕЕЗДА ==================== */
  function initChapter6Loop() {
    var widget = document.querySelector('[data-loop-widget]');
    if (!widget) return;

    var nodes = widget.querySelectorAll('[data-loop-node]');
    var output = widget.querySelector('[data-loop-output]');

    var steps = [
      {
        tag: 'Звено 01 → 02',
        title: 'Вынужденная смена адреса ломает базовую стабильность',
        text: 'Когда человек вынужден часто менять место жительства из-за угроз и давления, семья теряет привязку к району, школе и постоянной регистрации.'
      },
      {
        tag: 'Звено 02 → 03',
        title: 'Без постоянной регистрации закрываются базовые услуги',
        text: 'Как показала история Анар, отсутствие прописки не позволяет прикрепиться к поликлинике, официально трудоустроиться и встать в очередь на жильё.'
      },
      {
        tag: 'Звено 03 → 04',
        title: 'Падение дохода и отказ арендодателей',
        text: 'Без официального заработка почти вся социальная помощь уходит на аренду, а многодетной семье дополнительно отказывают в съёме квартир.'
      },
      {
        tag: 'Звено 04 → 01',
        title: 'Круг замыкается',
        text: 'Без стабильного жилья невозможно восстановить документы и устойчивый доход, а без документов и дохода — найти безопасное постоянное жильё.'
      }
    ];

    nodes.forEach(function (node) {
      node.addEventListener('click', function () {
        var idx = Number(node.getAttribute('data-loop-node'));
        nodes.forEach(function (n) {
          var active = n === node;
          n.classList.toggle('is-active', active);
          n.setAttribute('aria-selected', String(active));
        });
        if (output && steps[idx]) {
          output.innerHTML =
            '<span class="ch6-loop__step-tag">' +
            steps[idx].tag +
            '</span>' +
            '<h4 class="ch6-loop__panel-title">' +
            steps[idx].title +
            '</h4>' +
            '<p class="ch6-loop__panel-text">' +
            steps[idx].text +
            '</p>';
        }
      });
    });
  }

  /* ==================== 15. ГЛАВА 7: РАЗБОР ЗАЩИТНОГО ПРЕДПИСАНИЯ (СТ. 60) ==================== */
  function initChapter7Order() {
    var widget = document.querySelector('[data-order-widget]');
    if (!widget) return;

    var tabs = widget.querySelectorAll('[data-order-step]');
    var output = widget.querySelector('[data-order-output]');

    var details = [
      {
        title: 'Защита до завершения длительного суда',
        text: 'Защитное предписание действует 30 суток и выносится, если нет оснований для административного или уголовно-процессуального задержания. Оно позволяет установить ограничения и контроль незамедлительно.'
      },
      {
        title: 'Четыре прямых запрета для агрессора',
        text: 'Документ запрещает совершать насилие, разыскивать и преследовать пострадавшего, посещать его, а также вступать с ним в любой контакт против его воли.'
      },
      {
        title: 'Регулярный контроль не реже одного раза в 7 дней',
        text: 'Проверка соблюдения защитного предписания должна проводиться не реже одного раза в семь календарных дней. От качества этого контроля зависит реальная безопасность пострадавшего.'
      },
      {
        title: 'Ответственность за несоблюдение предписания',
        text: 'За нарушение установленных ограничений предусмотрена ответственность. Только за девять месяцев 2026 года в Казахстане за нарушение предписаний наказали 20,5 тысячи человек.'
      }
    ];

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var idx = Number(tab.getAttribute('data-order-step'));
        tabs.forEach(function (t) {
          var active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', String(active));
        });
        if (output && details[idx]) {
          output.innerHTML =
            '<h4 class="ch7-order-detail__title">' +
            details[idx].title +
            '</h4>' +
            '<p class="ch7-order-detail__text">' +
            details[idx].text +
            '</p>';
        }
      });
    });
  }

  /* ==================== 16. ГЛАВА 8: МОДЕЛЬ «5 ОПОР БЕЗОПАСНОСТИ» ==================== */
  function initChapter8Ecosystem() {
    var widget = document.querySelector('[data-ecosystem-widget]');
    if (!widget) return;

    var pillars = Array.prototype.slice.call(widget.querySelectorAll('[data-eco-pillar]'));
    var presetBtns = widget.querySelectorAll('[data-eco-preset]');
    var scoreEl = widget.querySelector('[data-eco-score]');
    var barEl = widget.querySelector('[data-eco-bar]');
    var summaryEl = widget.querySelector('[data-eco-summary]');

    var missingRisks = {
      police: 'нет быстрой оценки угрозы и первичной защиты',
      medicine: 'травмы не фиксируются, а здоровье остаётся без лечения',
      court: 'нет бережного расследования и правовой оценки насилия',
      social: 'после кризиса семья остаётся без жилья, документов и дохода',
      children: 'дети остаются один на один с травмой и буллингом'
    };

    function updateEcosystemUI() {
      var activeKeys = [];
      var missingKeys = [];

      pillars.forEach(function (btn) {
        var key = btn.getAttribute('data-eco-pillar');
        var active = btn.classList.contains('is-active');
        btn.setAttribute('aria-pressed', String(active));

        var statusEl = btn.querySelector('.ch8-pillar__status');
        if (statusEl) {
          statusEl.textContent = active ? 'Включено' : 'Выпало';
        }

        if (active) {
          activeKeys.push(key);
        } else {
          missingKeys.push(key);
        }
      });

      var count = activeKeys.length;
      if (scoreEl) {
        scoreEl.textContent = count + ' из ' + pillars.length + ' опор';
      }
      if (barEl) {
        barEl.style.width = (count / pillars.length) * 100 + '%';
      }

      /* Подсветка активного пресета */
      var isPunishmentOnly =
        count === 2 && activeKeys.indexOf('police') !== -1 && activeKeys.indexOf('court') !== -1;
      var isFull = count === pillars.length;

      presetBtns.forEach(function (btn) {
        var preset = btn.getAttribute('data-eco-preset');
        btn.classList.toggle(
          'is-active',
          (preset === 'punishment' && isPunishmentOnly) || (preset === 'full' && isFull)
        );
      });

      if (!summaryEl) return;

      if (isFull) {
        summaryEl.textContent =
          'Все пять институтов работают последовательно: угроза остановлена, здоровье и дети защищены, а у семьи есть реальная опора для возвращения к самостоятельной жизни.';
      } else if (count === 0) {
        summaryEl.textContent =
          'Без институтов защиты пострадавший остаётся полностью один на один с агрессором и последствиями насилия.';
      } else if (isPunishmentOnly) {
        summaryEl.textContent =
          'Дело доведено до приговора, но без медицины, социальной поддержки и работы с детьми семья после суда остаётся без жилья, дохода, лечения и защиты от последствий травмы.';
      } else {
        var gaps = missingKeys.map(function (k) {
          return missingRisks[k];
        });
        summaryEl.textContent =
          'Защита остаётся неполной — ' + gaps.join('; ') + '.';
      }
    }

    pillars.forEach(function (btn) {
      btn.addEventListener('click', function () {
        btn.classList.toggle('is-active');
        updateEcosystemUI();
      });
    });

    presetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var preset = btn.getAttribute('data-eco-preset');
        pillars.forEach(function (p) {
          var key = p.getAttribute('data-eco-pillar');
          if (preset === 'full') {
            p.classList.add('is-active');
          } else {
            p.classList.toggle('is-active', key === 'police' || key === 'court');
          }
        });
        updateEcosystemUI();
      });
    });

    updateEcosystemUI();
  }

  /* ==================== 17. ГЛАВА 9: КОПИРОВАНИЕ НОМЕРОВ И ПАМЯТКА ОКРУЖЕНИЯ ==================== */
  function copyTextFallback(text) {
    var textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
    } catch (e) {
      /* игнорируем, если браузер ограничил буфер */
    }
    document.body.removeChild(textarea);
  }

  function initChapter9Helpers() {
    var copyBtns = document.querySelectorAll('[data-copy-btn]');
    copyBtns.forEach(function (btn) {
      var defaultLabel = btn.textContent.trim();
      var timerId = null;

      btn.addEventListener('click', function () {
        var text = btn.getAttribute('data-copy-text') || '';
        if (!text) return;

        var done = function () {
          btn.textContent = 'Скопировано ✓';
          btn.classList.add('is-copied');
          window.clearTimeout(timerId);
          timerId = window.setTimeout(function () {
            btn.textContent = defaultLabel;
            btn.classList.remove('is-copied');
          }, 2000);
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done).catch(function () {
            copyTextFallback(text);
            done();
          });
        } else {
          copyTextFallback(text);
          done();
        }
      });
    });

    /* Памятка для окружения (аккордеон карточек) */
    var guideCards = document.querySelectorAll('[data-guide-card]');
    guideCards.forEach(function (card) {
      card.addEventListener('click', function () {
        var isOpen = card.classList.toggle('is-open');
        card.setAttribute('aria-expanded', String(isOpen));
      });
    });
  }

  /* ==================== 18. ГЛАВА 10: ИНТЕРАКТИВНЫЙ ЧЕРТЁЖ «ДОМ-КРЕПОСТЬ» ==================== */
  function initChapter10Fortress() {
    var widget = document.querySelector('[data-fortress-widget]');
    if (!widget) return;

    var chips = Array.prototype.slice.call(widget.querySelectorAll('[data-fortress-chip]'));
    var layers = widget.querySelectorAll('[data-bp-layer]');
    var toggleAllBtn = widget.querySelector('[data-fortress-toggle-all]');
    var stateEl = widget.querySelector('[data-fortress-state]');
    var outputEl = widget.querySelector('[data-fortress-output]');

    function syncFortress() {
      var activeCount = 0;

      chips.forEach(function (chip) {
        var key = chip.getAttribute('data-fortress-chip');
        var active = chip.classList.contains('is-active');
        chip.setAttribute('aria-pressed', String(active));

        if (active) activeCount += 1;

        layers.forEach(function (layer) {
          if (layer.getAttribute('data-bp-layer') === key) {
            layer.classList.toggle('is-active', active);
          }
        });
      });

      var allActive = activeCount === chips.length;
      if (toggleAllBtn) {
        toggleAllBtn.setAttribute('aria-pressed', String(allActive));
        toggleAllBtn.textContent = allActive ? 'Сбросить до базовых мер' : 'Собрать полную опору';
      }

      if (stateEl && outputEl) {
        if (activeCount === 0) {
          stateEl.textContent = 'Только базовый контур (временная защита)';
          outputEl.textContent =
            'Пока включены только временные меры: после выхода из кризисного центра семья всё ещё может оставаться уязвимой. Выберите опоры выше, чтобы завершить контур безопасности.';
        } else if (allActive) {
          stateEl.textContent = 'Контур завершён · 5 из 5 условий реальной безопасности';
          outputEl.textContent =
            'Когда за законом, судом и кризисным центром следуют жильё, работа, медицина, поддержка близких и защита детей, человек получает реальную возможность жить без страха.';
        } else {
          stateEl.textContent = 'Собрано ' + activeCount + ' из ' + chips.length + ' опор реальной жизни';
          outputEl.textContent =
            'Часть условий уже работает, но конструкция ещё не завершена: выпадение даже одного элемента снова делает положение семьи хрупким.';
        }
      }
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        chip.classList.toggle('is-active');
        syncFortress();
      });
    });

    if (toggleAllBtn) {
      toggleAllBtn.addEventListener('click', function () {
        var shouldEnable = toggleAllBtn.getAttribute('aria-pressed') !== 'true';
        chips.forEach(function (chip) {
          chip.classList.toggle('is-active', shouldEnable);
        });
        syncFortress();
      });
    }

    syncFortress();
  }
})();