(() => {
  const menuToggle = document.querySelector('[data-menu-toggle]');
  const menu = document.querySelector('[data-menu]');
  const menuLabel = document.querySelector('[data-menu-label]');

  const setMenuState = (isOpen) => {
    if (!menuToggle || !menu) return;
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menu.classList.toggle('is-open', isOpen);
    if (menuLabel) menuLabel.textContent = isOpen ? 'Close navigation' : 'Open navigation';
  };

  const closeMenu = () => {
    setMenuState(false);
  };

  menuToggle?.addEventListener('click', () => {
    const nextState = menuToggle.getAttribute('aria-expanded') !== 'true';
    setMenuState(nextState);
  });

  menu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  window.addEventListener('resize', () => {
    if (window.innerWidth > 780) closeMenu();
  });
  document.addEventListener('click', (event) => {
    if (!menu?.classList.contains('is-open') || !(event.target instanceof Node)) return;
    if (!menu.contains(event.target) && !menuToggle?.contains(event.target)) closeMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !menu?.classList.contains('is-open')) return;
    closeMenu();
    menuToggle?.focus();
  });

  const cards = [...document.querySelectorAll('[data-gallery] .project-card')];
  const filters = [...document.querySelectorAll('[data-filter]')];

  filters.forEach((button) => {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter;
      filters.forEach((item) => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      cards.forEach((card) => {
        const categories = (card.dataset.category || '').split(' ');
        card.hidden = filter !== 'all' && !categories.includes(filter);
      });
    });
  });

  const lightbox = document.querySelector('[data-lightbox]');
  const lightboxImage = document.querySelector('[data-lightbox-image]');
  const lightboxCaption = document.querySelector('[data-lightbox-caption]');
  let currentCard = 0;

  const visibleCards = () => cards.filter((card) => !card.hidden);

  const showCard = (index) => {
    const available = visibleCards();
    if (!available.length || !lightboxImage || !lightboxCaption) return;
    currentCard = (index + available.length) % available.length;
    const card = available[currentCard];
    const sourceImage = card.querySelector('img');
    lightboxImage.src = card.dataset.image || sourceImage?.src || '';
    lightboxImage.alt = sourceImage?.alt || 'JW project photo';
    lightboxCaption.textContent = card.dataset.caption || '';
  };

  const openLightbox = (card) => {
    if (!lightbox) return;
    currentCard = visibleCards().indexOf(card);
    showCard(currentCard);
    if (typeof lightbox.showModal === 'function') {
      lightbox.showModal();
      document.body.classList.add('is-locked');
    }
  };

  const closeLightbox = () => {
    lightbox?.close();
    document.body.classList.remove('is-locked');
  };

  cards.forEach((card) => card.addEventListener('click', () => openLightbox(card)));
  document.querySelector('[data-lightbox-close]')?.addEventListener('click', closeLightbox);
  document.querySelector('[data-lightbox-prev]')?.addEventListener('click', () => showCard(currentCard - 1));
  document.querySelector('[data-lightbox-next]')?.addEventListener('click', () => showCard(currentCard + 1));
  lightbox?.addEventListener('click', (event) => {
    if (event.target === lightbox) closeLightbox();
  });
  lightbox?.addEventListener('close', () => document.body.classList.remove('is-locked'));
  document.addEventListener('keydown', (event) => {
    if (!lightbox?.open) return;
    if (event.key === 'ArrowLeft') showCard(currentCard - 1);
    if (event.key === 'ArrowRight') showCard(currentCard + 1);
  });

  const singleLine = (value) => String(value || '').replace(/[\r\n\t]+/g, ' ').trim();

  const estimateEndpoint = (form) => {
    const action = form.getAttribute('action') || '';
    if (!action.startsWith('https://formsubmit.co/')) return '';
    return action.replace(/\/$/, '').replace('https://formsubmit.co/', 'https://formsubmit.co/ajax/');
  };

  // FormSubmit's AJAX endpoint returns success as the string "true" or "false".
  const readEstimateResult = async (response) => {
    let data = null;
    try {
      data = JSON.parse(await response.text());
    } catch {
      data = null;
    }
    if (String(data?.success) === 'true') return 'sent';
    if (/activat/i.test(String(data?.message || ''))) return 'activation';
    return 'failed';
  };

  const postEstimate = async (endpoint, payload) => {
    try {
      const body = new FormData();
      Object.entries(payload).forEach(([key, value]) => body.append(key, value));
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body,
        keepalive: true
      });
      return await readEstimateResult(response);
    } catch {
      return 'failed';
    }
  };

  document.querySelectorAll('[data-estimate-form]').forEach((estimateForm) => {
    const formNote = estimateForm.querySelector('[data-form-note]');
    const submitButton = estimateForm.querySelector('[type="submit"]');
    const submitLabel = submitButton ? submitButton.innerHTML : '';
    const endpoint = estimateEndpoint(estimateForm);

    const setNote = (message, kind, smsUrl) => {
      if (!formNote) return;
      formNote.classList.toggle('is-error', kind === 'is-error');
      formNote.classList.toggle('is-success', kind === 'is-success');
      const nodes = [document.createTextNode(message)];
      if (smsUrl) {
        const link = document.createElement('a');
        link.href = smsUrl;
        link.textContent = 'Open the prepared text';
        nodes.push(document.createTextNode(' '), link, document.createTextNode('.'));
      }
      formNote.replaceChildren(...nodes);
      const bar = document.querySelector('.mobile-cta');
      const barHeight = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().height : 0;
      const rect = formNote.getBoundingClientRect();
      const limit = window.innerHeight - barHeight - 16;
      if (rect.bottom > limit) window.scrollBy({ top: rect.bottom - limit });
      else if (rect.top < 72) window.scrollBy({ top: rect.top - 72 });
    };

    estimateForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!estimateForm.reportValidity()) return;
      const formData = new FormData(estimateForm);
      if (singleLine(formData.get('_honey'))) return;

      const name = singleLine(formData.get('name'));
      const phone = singleLine(formData.get('phone'));
      const email = singleLine(formData.get('email'));
      const reply = singleLine(formData.get('reply'));
      const project = singleLine(formData.get('project'));
      const zip = singleLine(formData.get('zip'));
      const location = singleLine(formData.get('location'));
      const timing = singleLine(formData.get('timing'));
      const details = singleLine(formData.get('details'));

      if (reply === 'Email' && !email) {
        setNote('Add an email address or choose call or text as the best way to reply.', 'is-error');
        estimateForm.querySelector('[name="email"]')?.focus();
        return;
      }

      const message = [
        'Hi Jimmie, I found JW Painting & Flooring online and would like to request an estimate.',
        `Name: ${name}`,
        `Phone: ${phone}`,
        email ? `Email: ${email}` : '',
        `Best reply: ${reply}`,
        `Project: ${project}`,
        `ZIP: ${zip}`,
        location ? `Location: ${location}` : '',
        `Timing: ${timing}`,
        `Details: ${details}`
      ].filter(Boolean).join('\n');
      const smsUrl = `sms:+19042332110?body=${encodeURIComponent(message)}`;
      const payload = {
        _subject: `JW website estimate: ${name} — ${project}`.slice(0, 140),
        _template: 'table',
        _captcha: 'false',
        _url: window.location.href,
        Name: name,
        Phone: phone,
        'Best way to reply': reply,
        Project: project,
        ZIP: zip,
        Timing: timing,
        Details: details,
        'Submitted from': estimateForm.getAttribute('data-estimate-source') || document.title
      };
      if (email) {
        payload.Email = email;
        payload._replyto = email;
      }
      if (location) payload.Location = location;

      if (submitButton) {
        submitButton.disabled = true;
        submitButton.setAttribute('aria-busy', 'true');
        submitButton.textContent = 'Sending request…';
      }
      setNote('Sending your request to JW by email, and opening a prepared text.', null, smsUrl);

      const delivery = endpoint ? postEstimate(endpoint, payload) : Promise.resolve('failed');
      const restoreButton = () => {
        if (!submitButton) return;
        submitButton.disabled = false;
        submitButton.removeAttribute('aria-busy');
        submitButton.innerHTML = submitLabel;
      };
      delivery.then((outcome) => {
        const messages = {
          sent: 'Your estimate request was emailed to JW. You can also send a copy by text. Review the message, then press Send.',
          activation: 'This request may not arrive by email until JW confirms the form. Send the prepared text so JW receives it now, or call (904) 233-2110.',
          failed: 'The email to JW did not go through. Send the prepared text so JW still receives the request, or call (904) 233-2110.'
        };
        setNote(messages[outcome] || messages.failed, outcome === 'sent' ? 'is-success' : 'is-error', smsUrl);
        restoreButton();
      });
      window.location.href = smsUrl;
    });
  });

  document.querySelectorAll('[data-year]').forEach((item) => {
    item.textContent = String(new Date().getFullYear());
  });
})();
