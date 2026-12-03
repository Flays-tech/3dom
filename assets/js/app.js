/* ============================================================
   3Dom — интерактивность
   Без зависимостей: навигация, reveal, параллакс, фильтры,
   модалки, маска телефона и валидация формы.
   ============================================================ */

(function () {
  'use strict';

  /* ---------------------------------------------------------
     Настройка отправки заявки.
     Вставьте токен Telegram-бота и chat_id, чтобы форма
     отправляла заявки в чат. Пока значения пусты, форма
     работает в честном демо-режиме и ничего не отправляет.
     Внимание: токен в клиентском коде виден пользователям —
     для продакшена лучше серверный прокси.
     --------------------------------------------------------- */
  const TELEGRAM = {
    botToken: '',
    chatId: ''
  };

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Хедер ---------- */
  const header = document.querySelector('.site-header');
  const nav = document.getElementById('nav');
  const navToggle = document.querySelector('.nav-toggle');

  function updateScrollLock() {
    const menuOpen = nav && nav.classList.contains('is-open');
    const dialogOpen = !!document.querySelector('dialog[open]');
    document.body.classList.toggle('is-locked', menuOpen || dialogOpen);
  }

  function closeMenu() {
    if (!nav || !navToggle || !header) return;
    nav.classList.remove('is-open');
    header.classList.remove('menu-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Открыть меню');
    updateScrollLock();
  }

  function onHeaderScroll() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 40);
  }
  onHeaderScroll();
  window.addEventListener('scroll', onHeaderScroll, { passive: true });

  if (navToggle && nav && header) {
    navToggle.addEventListener('click', function () {
      const isOpen = nav.classList.toggle('is-open');
      header.classList.toggle('menu-open', isOpen);
      navToggle.setAttribute('aria-expanded', String(isOpen));
      navToggle.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
      updateScrollLock();
    });

    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeMenu();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeMenu();
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth >= 900) closeMenu();
    });
  }

  /* ---------- Плавный скролл по якорям ---------- */
  const anchorLinks = Array.from(document.querySelectorAll('a[href^="#"]')).filter(function (link) {
    const hash = link.getAttribute('href');
    return hash && hash.length > 1 && !link.classList.contains('skip-link');
  });

  anchorLinks.forEach(function (link) {
    link.addEventListener('click', function (event) {
      const hash = link.getAttribute('href');
      const target = document.getElementById(hash.slice(1));
      if (!target) return;

      event.preventDefault();
      closeMenu();

      const headerHeight = header ? header.getBoundingClientRect().height : 0;
      const top = target.getBoundingClientRect().top + window.scrollY - headerHeight - 14;

      window.scrollTo({
        top: Math.max(top, 0),
        behavior: prefersReducedMotion ? 'auto' : 'smooth'
      });

      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', hash);
      }
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
  });

  /* ---------- Появление секций ---------- */
  const revealElements = Array.from(document.querySelectorAll('[data-reveal]'));

  if (revealElements.length) {
    if ('IntersectionObserver' in window && !prefersReducedMotion) {
      const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const siblings = el.parentElement
            ? Array.from(el.parentElement.children).filter(function (node) {
                return node.hasAttribute('data-reveal');
              })
            : [el];
          const index = siblings.indexOf(el);
          el.style.transitionDelay = Math.min(Math.max(index, 0), 6) * 70 + 'ms';
          el.classList.add('is-visible');
          observer.unobserve(el);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

      revealElements.forEach(function (el) { observer.observe(el); });
    } else {
      revealElements.forEach(function (el) { el.classList.add('is-visible'); });
    }
  }

  /* ---------- Параллакс hero ---------- */
  const hero = document.querySelector('.hero');
  const heroMedia = document.querySelector('.hero__media');

  if (hero && heroMedia && !prefersReducedMotion) {
    let ticking = false;

    const updateParallax = function () {
      if (window.innerWidth < 900) {
        heroMedia.style.transform = '';
      } else {
        const offset = Math.min(window.scrollY, hero.offsetHeight);
        heroMedia.style.transform = 'translate3d(0, ' + (offset * 0.14).toFixed(1) + 'px, 0)';
      }
      ticking = false;
    };

    window.addEventListener('scroll', function () {
      if (!ticking) {
        window.requestAnimationFrame(updateParallax);
        ticking = true;
      }
    }, { passive: true });
    window.addEventListener('resize', updateParallax, { passive: true });
  }

  /* ---------- Диалоги ---------- */
  const viewDialog = document.getElementById('view-dialog');
  const privacyDialog = document.getElementById('privacy-dialog');
  const viewObject = document.getElementById('view-dialog-object');
  const viewComment = document.getElementById('view-comment');
  const viewForm = document.getElementById('view-form');
  const viewName = document.getElementById('view-name');
  const viewPhone = document.getElementById('view-phone');
  const viewSubmit = viewForm ? viewForm.querySelector('button[type="submit"]') : null;
  const viewTimes = viewForm ? Array.from(viewForm.querySelectorAll('input[name="time"]')) : [];
  const viewTimesBlock = document.getElementById('view-times');
  const viewEyebrow = document.getElementById('view-dialog-eyebrow');
  const viewTitle = document.getElementById('view-dialog-title');
  const viewCommentLabel = document.getElementById('view-comment-label');
  let viewTimeSuffix = '';
  let viewMode = 'object';

  /* Одна модалка на два сценария: просмотр объекта и вопрос */
  function setViewMode(mode) {
    viewMode = mode === 'question' ? 'question' : 'object';
    const isQuestion = viewMode === 'question';
    if (viewEyebrow) viewEyebrow.textContent = isQuestion ? 'Обратная связь' : 'Просмотр объекта';
    if (viewTitle) viewTitle.textContent = isQuestion ? 'Задать вопрос' : 'Запись на просмотр';
    if (viewCommentLabel) viewCommentLabel.textContent = isQuestion ? 'Текст вопроса' : 'Комментарий';
    if (viewTimesBlock) viewTimesBlock.hidden = isQuestion;
    if (viewComment) {
      viewComment.placeholder = isQuestion
        ? 'Например: подбираем квартиру в Волгограде до 6 млн, нужна ипотека'
        : '';
    }
    if (viewSubmit) viewSubmit.textContent = isQuestion ? 'Отправить вопрос' : 'Записаться';
  }

  /* Кнопка «Записаться» активна только при корректных имени и телефоне */
  function updateViewSubmit() {
    if (!viewSubmit) return;
    const nameOk = viewName && viewName.value.trim().length >= 2;
    const phoneOk = viewPhone && digitsOnly(viewPhone.value).length === 11;
    viewSubmit.disabled = !(nameOk && phoneOk);
  }

  /* Комментарий: базовый текст про объект + выбранное время */
  function applyViewTime() {
    if (!viewComment) return;
    let text = viewComment.value;
    if (viewTimeSuffix && text.slice(-viewTimeSuffix.length) === viewTimeSuffix) {
      text = text.slice(0, text.length - viewTimeSuffix.length);
    }
    const checked = viewTimes.find(function (input) { return input.checked; });
    viewTimeSuffix = checked ? ' Удобное время: ' + checked.value : '';
    viewComment.value = (text + viewTimeSuffix).trim();
  }

  function setViewObject(objectName) {
    setViewMode('object');
    viewTimeSuffix = '';
    viewTimes.forEach(function (input) { input.checked = false; });
    if (viewObject) viewObject.textContent = objectName;
    if (viewComment) {
      viewComment.value = objectName ? 'Хочу записаться на просмотр: ' + objectName + '.' : '';
    }
  }

  function openDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    updateScrollLock();
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
      updateScrollLock();
    }
  }

  document.querySelectorAll('.card__cta').forEach(function (button) {
    button.addEventListener('click', function () {
      const objectName = button.dataset.object || '';
      setViewObject(objectName);
      openDialog(viewDialog);
      window.setTimeout(function () {
        const nameField = document.getElementById('view-name');
        if (nameField) nameField.focus();
      }, 80);
    });
  });

  document.querySelectorAll('[data-open-question]').forEach(function (button) {
    button.addEventListener('click', function () {
      setViewMode('question');
      viewTimeSuffix = '';
      viewTimes.forEach(function (input) { input.checked = false; });
      if (viewObject) viewObject.textContent = '';
      if (viewComment) viewComment.value = '';
      if (viewForm) {
        const status = viewForm.querySelector('.form-status');
        if (status) {
          status.className = 'form-status';
          status.textContent = '';
        }
        updateViewSubmit();
      }
      openDialog(viewDialog);
      window.setTimeout(function () {
        if (viewName) viewName.focus();
      }, 80);
    });
  });

  document.querySelectorAll('[data-open-privacy]').forEach(function (button) {
    button.addEventListener('click', function () {
      openDialog(privacyDialog);
    });
  });

  document.querySelectorAll('[data-close-dialog]').forEach(function (button) {
    button.addEventListener('click', function () {
      const dialog = button.closest('dialog');
      closeDialog(dialog);
    });
  });

  [viewDialog, privacyDialog].forEach(function (dialog) {
    if (!dialog) return;
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) closeDialog(dialog);
    });
    dialog.addEventListener('close', updateScrollLock);
    dialog.addEventListener('cancel', function () {
      window.setTimeout(updateScrollLock, 0);
    });
  });

  if (viewForm) {
    viewForm.addEventListener('input', function (event) {
      if (event.target === viewName || event.target === viewPhone) updateViewSubmit();
    });
    viewTimes.forEach(function (input) {
      input.addEventListener('change', applyViewTime);
    });
    updateViewSubmit();
  }

  /* ---------- Фильтры каталога ---------- */
  const filtersForm = document.getElementById('filters');
  const cards = Array.from(document.querySelectorAll('#cards .card'));
  const districtSelect = document.getElementById('filter-district');
  const priceMinInput = document.getElementById('filter-price-min');
  const priceMaxInput = document.getElementById('filter-price-max');
  const areaMinInput = document.getElementById('filter-area-min');
  const filtersCount = document.getElementById('filters-count');
  const emptyState = document.getElementById('catalog-empty');
  const emptyReset = document.getElementById('catalog-reset-empty');

  function pluralObjects(count) {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return 'объект';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'объекта';
    return 'объектов';
  }

  function applyFilters() {
    if (!filtersForm || !cards.length) return;

    const checkedType = filtersForm.querySelector('input[name="type"]:checked');
    const type = checkedType ? checkedType.value : 'all';
    const district = districtSelect ? districtSelect.value : 'all';
    const minPrice = priceMinInput && priceMinInput.value !== '' ? Number(priceMinInput.value) : 0;
    const maxPrice = priceMaxInput && priceMaxInput.value !== '' ? Number(priceMaxInput.value) : Infinity;
    const minArea = areaMinInput && areaMinInput.value !== '' ? Number(areaMinInput.value) : 0;

    let visibleCount = 0;

    cards.forEach(function (card) {
      const price = Number(card.dataset.price);
      const area = Number(card.dataset.area);
      const matches =
        (type === 'all' || card.dataset.type === type) &&
        (district === 'all' || card.dataset.district === district) &&
        price >= minPrice &&
        price <= maxPrice &&
        area >= minArea;

      card.hidden = !matches;
      if (matches) visibleCount += 1;
    });

    if (filtersCount) {
      filtersCount.textContent = visibleCount + ' ' + pluralObjects(visibleCount);
    }
    if (emptyState) emptyState.hidden = visibleCount !== 0;
  }

  if (filtersForm) {
    filtersForm.addEventListener('input', applyFilters);
    filtersForm.addEventListener('change', applyFilters);

    filtersForm.addEventListener('reset', function () {
      window.setTimeout(function () {
        Array.from(filtersForm.querySelectorAll('.is-invalid')).forEach(function (field) {
          field.classList.remove('is-invalid');
        });
        applyFilters();
      }, 0);
    });

    if (emptyReset) {
      emptyReset.addEventListener('click', function () {
        filtersForm.reset();
        applyFilters();
      });
    }

    applyFilters();
  }

  /* ---------- FAQ: один открытый ответ ---------- */
  const faqItems = Array.from(document.querySelectorAll('.faq-item'));
  faqItems.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (!item.open) return;
      faqItems.forEach(function (other) {
        if (other !== item && other.open) other.open = false;
      });
    });
  });

  /* ---------- Телефон и формы ---------- */
  const phoneInputs = Array.from(document.querySelectorAll('input[type="tel"]'));

  function digitsOnly(value) {
    return value.replace(/\D/g, '');
  }

  function formatPhone(value) {
    let digits = digitsOnly(value);
    if (!digits) return '';
    if (digits[0] === '8') digits = '7' + digits.slice(1);
    if (digits[0] !== '7') digits = '7' + digits;
    digits = digits.slice(0, 11);

    let result = '+7';
    if (digits.length > 1) result += ' (' + digits.slice(1, 4);
    if (digits.length >= 5) result += ') ' + digits.slice(4, 7);
    if (digits.length >= 8) result += '-' + digits.slice(7, 9);
    if (digits.length >= 10) result += '-' + digits.slice(9, 11);
    return result;
  }

  phoneInputs.forEach(function (input) {
    input.addEventListener('input', function () {
      input.value = formatPhone(input.value);
    });
  });

  function setFieldState(field, invalid) {
    if (!field) return;
    field.classList.toggle('is-invalid', invalid);
    if (invalid) {
      field.setAttribute('aria-invalid', 'true');
    } else {
      field.removeAttribute('aria-invalid');
    }
  }

  function validateForm(form) {
    const nameField = form.querySelector('input[name="name"]');
    const phoneField = form.querySelector('input[name="phone"]');
    const consentField = form.querySelector('input[name="consent"]');

    const nameInvalid = !nameField || nameField.value.trim().length < 2;
    const phoneInvalid = !phoneField || digitsOnly(phoneField.value).length < 11;
    const consentInvalid = !consentField || !consentField.checked;

    setFieldState(nameField, nameInvalid);
    setFieldState(phoneField, phoneInvalid);
    setFieldState(consentField, consentInvalid);

    if (nameInvalid || phoneInvalid || consentInvalid) {
      const firstInvalid = nameInvalid ? nameField : phoneInvalid ? phoneField : consentField;
      if (firstInvalid) firstInvalid.focus();
      return null;
    }

    return {
      name: nameField.value.trim(),
      phone: phoneField.value.trim(),
      comment: form.querySelector('textarea') ? form.querySelector('textarea').value.trim() : ''
    };
  }

  async function sendLead(data, objectName) {
    if (!TELEGRAM.botToken || !TELEGRAM.chatId) {
      return { mode: 'demo' };
    }

    const lines = [
      'Новая заявка с сайта 3Dom',
      'Имя: ' + data.name,
      'Телефон: ' + data.phone
    ];
    if (data.comment) lines.push('Комментарий: ' + data.comment);
    if (objectName) lines.push('Объект: ' + objectName);

    try {
      const response = await fetch(
        'https://api.telegram.org/bot' + TELEGRAM.botToken + '/sendMessage',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: TELEGRAM.chatId, text: lines.join('\n') })
        }
      );
      return response.ok ? { mode: 'ok' } : { mode: 'error' };
    } catch (error) {
      return { mode: 'error' };
    }
  }

  const DEMO_MESSAGE =
    'Демо-режим: заявка не отправлена. ' +
    'Позвоните <a href="tel:+78442600551">+7 (8442) 60-05-51</a> — ответим на вопросы и подберём время встречи.';

  function bindLeadForm(form) {
    if (!form) return;
    const status = form.querySelector('.form-status');
    const submit = form.querySelector('button[type="submit"]');

    form.addEventListener('input', function (event) {
      const field = event.target;
      if (field && field.matches('input, textarea, select')) {
        field.classList.remove('is-invalid');
        field.removeAttribute('aria-invalid');
      }
    });

    form.addEventListener('submit', async function (event) {
      event.preventDefault();

      if (!validateForm(form)) {
        if (status) {
          status.className = 'form-status form-status--error';
          status.textContent = 'Проверьте имя, телефон и согласие с политикой конфиденциальности.';
        }
        return;
      }

      const data = validateForm(form);
      if (!data) return;

      const objectName = form.id === 'view-form' && viewObject ? viewObject.textContent.trim() : '';
      const originalLabel = submit ? submit.textContent : '';

      if (submit) {
        submit.disabled = true;
        submit.textContent = 'Отправляем…';
      }
      if (status) {
        status.className = 'form-status';
        status.textContent = '';
      }

      const result = await sendLead(data, objectName);

      if (submit) {
        submit.disabled = false;
        submit.textContent = originalLabel;
      }

      if (!status) return;

      if (result.mode === 'demo') {
        status.className = 'form-status form-status--demo';
        status.innerHTML = form.id === 'view-form' && viewMode === 'question'
          ? 'Демо-режим: вопрос не отправлен. Позвоните <a href="tel:+78442600551">+7 (8442) 60-05-51</a> — ответим лично.'
          : DEMO_MESSAGE;
      } else if (result.mode === 'ok') {
        status.className = 'form-status form-status--ok';
        status.textContent = 'Заявка отправлена. Спасибо — свяжемся с вами по указанному номеру.';
        form.reset();
        if (form.id === 'lead-form') {
          leadTimeSuffix = '';
          leadTimeInputs.forEach(function (input) { input.checked = false; });
        }
        if (form.id === 'view-form') {
          viewTimeSuffix = '';
          viewTimes.forEach(function (input) { input.checked = false; });
          updateViewSubmit();
        }
        if (form.id === 'view-form' && viewDialog) {
          window.setTimeout(function () { closeDialog(viewDialog); }, 1600);
        }
      } else {
        status.className = 'form-status form-status--error';
        status.textContent = 'Не удалось отправить заявку. Попробуйте ещё раз или позвоните +7 (8442) 60-05-51.';
      }
    });
  }

  /* ---------- Удобное время для звонка (форма консультации) ---------- */
  const leadTimeInputs = Array.from(document.querySelectorAll('#lead-form input[name="call-time"]'));
  const leadCommentInput = document.getElementById('lead-comment');
  let leadTimeSuffix = '';

  function applyLeadTime() {
    if (!leadCommentInput) return;
    let text = leadCommentInput.value;
    if (leadTimeSuffix && text.slice(-leadTimeSuffix.length) === leadTimeSuffix) {
      text = text.slice(0, text.length - leadTimeSuffix.length);
    }
    const checked = leadTimeInputs.find(function (input) { return input.checked; });
    const label = checked ? 'Удобное время для звонка: ' + checked.value : '';
    leadTimeSuffix = label ? (text ? ' ' + label : label) : '';
    leadCommentInput.value = (text + leadTimeSuffix).trim();
  }

  leadTimeInputs.forEach(function (input) {
    input.addEventListener('change', applyLeadTime);
  });

  bindLeadForm(document.getElementById('lead-form'));
  bindLeadForm(document.getElementById('view-form'));

})();
