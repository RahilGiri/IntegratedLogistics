/* ==========================================================================
   Integrated Logistics — Flagship Interactive Engine (Vanilla JS)
   ========================================================================== */

// Paste your deployed Google Apps Script Web App URL below (from google-apps-script/Code.gs)
// Example: 'https://script.google.com/macros/s/AKfycb.../exec'
const FORM_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzEA3lxqUj7X-o2rgHhFNmPPh0YmFtmHwJ7l7jelDmgqtVsc3TiU8PXwyceDcYmZ9TM8Q/exec';

document.addEventListener('DOMContentLoaded', () => {
  // Shared Google Apps Script form submission handler
  const wireInquiryForm = (form, alertEl, sourceLabel) => {
    if (!form) return;
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';

    const showAlert = (msg, isError = false) => {
      if (!alertEl) return;
      alertEl.classList.toggle('is-error', isError);
      const span = alertEl.querySelector('span');
      if (span) span.textContent = msg;
      else alertEl.textContent = msg;
      alertEl.classList.add('active');
      alertEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const fd = new FormData(form);
      const payload = {
        source: sourceLabel,
        name: (fd.get('name') || '').toString().trim(),
        phone: (fd.get('phone') || '').toString().trim(),
        email: (fd.get('email') || '').toString().trim(),
        subject: (fd.get('subject') || '').toString().trim(),
        service: (fd.get('service') || '').toString().trim(),
        origin: (fd.get('origin') || '').toString().trim(),
        destination: (fd.get('destination') || '').toString().trim(),
        message: (fd.get('message') || '').toString().trim(),
        website: (fd.get('website') || '').toString().trim(), // honeypot
        pageUrl: window.location.href,
      };

      // Helpful fallback if the Google Apps Script URL hasn't been configured yet
      if (!FORM_ENDPOINT || FORM_ENDPOINT.includes('PASTE_YOUR_GOOGLE_APPS_SCRIPT_URL')) {
        showAlert('Form backend is not connected yet. Paste your Google Apps Script URL into FORM_ENDPOINT in js/main.js — or call/WhatsApp +91 82950-48698.', true);
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }

      try {
        const res = await fetch(FORM_ENDPOINT, {
          method: 'POST',
          redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload),
        });
        const text = await res.text();
        let result;
        try {
          result = JSON.parse(text);
        } catch (_) {
          result = { status: res.ok ? 'success' : 'error', message: text.slice(0, 140) };
        }
        if (result.status === 'success') {
          showAlert('Thank you! Your inquiry has been sent. Our dispatch desk will contact you shortly.', false);
          form.reset();
        } else {
          showAlert(`Submission error: ${result.message || 'Please try again or call/WhatsApp +91 82950-48698.'}`, true);
        }
      } catch (err) {
        console.error('Form submission failed:', err);
        showAlert('Could not send right now. Please try again or call/WhatsApp +91 82950-48698.', true);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHtml;
        }
      }
    });
  };
  // 1. Dynamic copyright year
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  // 2. Sticky header compact state + scroll-progress rail
  const header = document.querySelector('.header');
  const progressBar = document.querySelector('.scroll-progress-bar');
  const onScroll = () => {
    const y = window.scrollY;
    if (header) header.classList.toggle('scrolled', y > 24);
    if (progressBar) {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      progressBar.style.width = `${Math.min(100, (y / max) * 100).toFixed(2)}%`;
    }
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // 3. Live IST Dispatch Status Indicator
  const statusBadges = document.querySelectorAll('[data-ist-status]');
  if (statusBadges.length > 0) {
    const updateIST = () => {
      try {
        const now = new Date();
        const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
        const day = ist.getDay(); // 0 = Sun
        const mins = ist.getHours() * 60 + ist.getMinutes();
        const isOpen = day === 0 ? (mins >= 600 && mins < 840) : (mins >= 540 && mins < 1200);
        const label = isOpen ? 'Dispatch Open • IST' : '24/7 Line Active';
        statusBadges.forEach((badge) => {
          const textEl = badge.querySelector('span');
          if (textEl) textEl.textContent = label;
          badge.classList.toggle('is-closed', !isOpen);
        });
      } catch (_) {
        // Fallback already rendered in HTML
      }
    };
    updateIST();
    setInterval(updateIST, 60000);
  }

  // 4. Accessible mobile navigation drawer
  const nav = document.querySelector('.navbar');
  const openBtn = document.querySelector('.nav-toggle');
  const closeBtn = document.querySelector('.nav-close');
  const overlay = document.querySelector('.nav-overlay');

  const setNavOpen = (isOpen) => {
    if (!nav || !overlay || !openBtn) return;
    nav.classList.toggle('active', isOpen);
    overlay.classList.toggle('active', isOpen);
    openBtn.setAttribute('aria-expanded', String(isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
    if (isOpen && closeBtn) closeBtn.focus();
  };

  if (openBtn && nav && overlay) {
    openBtn.addEventListener('click', () => setNavOpen(true));
    if (closeBtn) closeBtn.addEventListener('click', () => setNavOpen(false));
    overlay.addEventListener('click', () => setNavOpen(false));
    nav.querySelectorAll('a, button[data-open-quote]').forEach((el) => {
      el.addEventListener('click', () => setNavOpen(false));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('active')) {
        setNavOpen(false);
        openBtn.focus();
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 920 && nav.classList.contains('active')) setNavOpen(false);
    });
  }

  // 5. Slide-over Quick-Quote Drawer (global across all pages)
  const quoteDrawer = document.getElementById('quote-drawer');
  const quoteBackdrop = document.getElementById('quote-backdrop');
  const quoteForm = document.getElementById('quick-quote-form');
  const quoteAlert = document.getElementById('quick-quote-success');

  const openQuote = (prefill = {}) => {
    if (!quoteDrawer || !quoteBackdrop) return;
    if (prefill.origin && quoteDrawer.querySelector('#qq-origin')) {
      quoteDrawer.querySelector('#qq-origin').value = prefill.origin;
    }
    if (prefill.destination && quoteDrawer.querySelector('#qq-dest')) {
      quoteDrawer.querySelector('#qq-dest').value = prefill.destination;
    }
    if (prefill.service && quoteDrawer.querySelector('#qq-service')) {
      quoteDrawer.querySelector('#qq-service').value = prefill.service;
    }
    if (prefill.message && quoteDrawer.querySelector('#qq-note')) {
      quoteDrawer.querySelector('#qq-note').value = prefill.message;
    }
    if (quoteAlert) quoteAlert.classList.remove('active');
    quoteDrawer.classList.add('active');
    quoteBackdrop.classList.add('active');
    quoteDrawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    const firstInput = quoteDrawer.querySelector('input, select');
    if (firstInput) setTimeout(() => firstInput.focus(), 120);
  };

  const closeQuote = () => {
    if (!quoteDrawer || !quoteBackdrop) return;
    quoteDrawer.classList.remove('active');
    quoteBackdrop.classList.remove('active');
    quoteDrawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  window.openQuickQuote = openQuote;

  if (quoteDrawer && quoteBackdrop) {
    document.querySelectorAll('[data-open-quote]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openQuote({
          origin: btn.getAttribute('data-origin') || '',
          destination: btn.getAttribute('data-dest') || '',
          service: btn.getAttribute('data-service') || '',
          message: btn.getAttribute('data-note') || '',
        });
      });
    });
    const qClose = quoteDrawer.querySelector('.quote-close');
    if (qClose) qClose.addEventListener('click', closeQuote);
    quoteBackdrop.addEventListener('click', closeQuote);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && quoteDrawer.classList.contains('active')) closeQuote();
    });
    wireInquiryForm(quoteForm, quoteAlert, 'Quick-Quote Drawer');
  }

  // 6. Scroll reveals (IntersectionObserver + fast-scroll/anchor-jump safety sweep)
  const reveals = Array.from(document.querySelectorAll('.reveal, .process-rail-wrap'));
  if (reveals.length > 0) {
    const revealPassed = () => {
      const cutoff = window.innerHeight * 1.02;
      reveals.forEach((el) => {
        if (!el.classList.contains('is-visible') && el.getBoundingClientRect().top < cutoff) {
          el.classList.add('is-visible');
        }
      });
    };
    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const obs = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.04, rootMargin: '0px 0px 40px 0px' });
      reveals.forEach((el) => obs.observe(el));
      window.addEventListener('scroll', revealPassed, { passive: true });
      revealPassed();
    } else {
      reveals.forEach((el) => el.classList.add('is-visible'));
    }
  }

  // 7. Smooth KPI Counters
  const counters = document.querySelectorAll('[data-count]');
  if (counters.length > 0) {
    const animateCounter = (el) => {
      const target = Number(el.getAttribute('data-count'));
      const suffix = el.getAttribute('data-suffix') || '';
      if (!Number.isFinite(target)) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        el.textContent = `${target}${suffix}`;
        return;
      }
      const duration = 1250;
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = `${Math.round(target * eased)}${suffix}`;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    if ('IntersectionObserver' in window) {
      const cObs = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.35 });
      counters.forEach((el) => cObs.observe(el));
    } else {
      counters.forEach(animateCounter);
    }
  }

  // 8. Interactive PAN-India SVG Hub & Corridor Map
  const HUB_DATA = {
    hissar: {
      code: 'Head Office • North',
      name: 'Hissar',
      role: 'Registered Head Office',
      address: 'Plot No. 79, Gali No. 2, Ganesh Nagar, Delhi Road, Hissar – 125001',
      phone: '82950-48698, 98185-53144',
      tel: '8295048698',
      email: 'admin@integratedlogistics.co.in',
      facilities: ['Head Admin', 'Central Booking', 'GST Desk'],
      corridors: ['hissar-delhi', 'hissar-jaipur'],
    },
    delhi: {
      code: 'North Zone Office',
      name: 'Delhi',
      role: 'Controlling Office',
      address: '582, G/F, Zindpur Village, Near SDM Office, Alipur, Delhi – 110036',
      phone: '93068-62567',
      tel: '9306862567',
      email: 'admin@integratedlogistics.co.in',
      facilities: ['Fleet Management', 'Dispatch Control', '24×7 Line Desk'],
      corridors: ['hissar-delhi', 'delhi-jaipur', 'delhi-chd'],
    },
    ahmedabad: {
      code: 'West Zone Office',
      name: 'Ahmedabad',
      role: 'Booking Office',
      address: 'A-8, Estate, Nr. Ujala Circle, Sarkhej, Ahmedabad – 382210',
      phone: '82950-48697',
      tel: '8295048697',
      email: 'admin@integratedlogistics.co.in',
      facilities: ['Freight Booking', 'Regional Consolidation', 'Express Feeder'],
      corridors: ['delhi-jaipur', 'jaipur-amd', 'amd-ank'],
    },
    ankleshwar: {
      code: 'West Zone Hub',
      name: 'Ankleshwar',
      role: 'Transshipment Centre',
      address: '182, Sitaram Market, Old N.H-8, Ankleshwar – 393002',
      phone: '82950-48695, 96648-74523',
      tel: '8295048695',
      email: 'admin@integratedlogistics.co.in',
      facilities: ['50,000 sq ft Warehouse', '24/7 Loading Docks', 'CCTV Security'],
      corridors: ['amd-ank', 'ank-vapi'],
    },
    vapi: {
      code: 'West Zone Office',
      name: 'Vapi',
      role: 'Divisional Office',
      address: 'Shop No. 1, Ground Floor, Old Check Post, Vapi – 396195',
      phone: '82950-48696',
      tel: '8295048696',
      email: 'admin@integratedlogistics.co.in',
      facilities: ['Booking Desk', 'Local Distribution', 'Industrial Belt'],
      corridors: ['ank-vapi', 'vapi-mum'],
    },
    mumbai: {
      code: 'West Zone Office',
      name: 'Mumbai',
      role: 'Booking Office (Bhiwandi)',
      address: 'Sonapur, Bhiwandi, Maharashtra',
      phone: '82950-48698',
      tel: '8295048698',
      email: 'admin@integratedlogistics.co.in',
      facilities: ['Freight Booking', 'Cargo Staging', 'Maharashtra Corridor'],
      corridors: ['vapi-mum', 'mum-pune'],
    },
  };

  const hubPanel = document.getElementById('hub-panel');
  if (hubPanel) {
    const pins = document.querySelectorAll('[data-hub-pin]');
    const tabs = document.querySelectorAll('[data-hub-tab]');
    const lines = document.querySelectorAll('[data-corridor]');
    const bodyEl = document.getElementById('hub-detail-body');

    const selectHub = (key) => {
      const h = HUB_DATA[key];
      if (!h) return;
      pins.forEach((p) => {
        const active = p.getAttribute('data-hub-pin') === key;
        p.classList.toggle('is-active', active);
        p.setAttribute('aria-pressed', String(active));
      });
      tabs.forEach((t) => {
        const active = t.getAttribute('data-hub-tab') === key;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-pressed', String(active));
      });
      lines.forEach((l) => {
        l.classList.toggle('is-active', h.corridors.includes(l.getAttribute('data-corridor')));
      });

      document.getElementById('hub-code').textContent = h.code;
      document.getElementById('hub-name').textContent = h.name;
      document.getElementById('hub-role').textContent = h.role;
      document.getElementById('hub-address').textContent = h.address;
      const phoneEl = document.getElementById('hub-phone');
      phoneEl.textContent = h.phone;
      phoneEl.href = `tel:${h.tel}`;
      const callBtn = document.getElementById('hub-call-btn');
      if (callBtn) callBtn.href = `tel:${h.tel}`;
      const quoteBtn = document.getElementById('hub-quote-btn');
      if (quoteBtn) quoteBtn.setAttribute('data-origin', h.name);
      const facWrap = document.getElementById('hub-facilities');
      if (facWrap) {
        facWrap.innerHTML = h.facilities.map((f) => `<span class="hub-chip">${f}</span>`).join('');
      }
      if (bodyEl) {
        bodyEl.classList.remove('is-switching');
        void bodyEl.offsetWidth;
        bodyEl.classList.add('is-switching');
      }
    };

    pins.forEach((p) => {
      p.addEventListener('click', () => selectHub(p.getAttribute('data-hub-pin')));
      p.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectHub(p.getAttribute('data-hub-pin'));
        }
      });
    });
    tabs.forEach((t) => {
      t.addEventListener('click', () => selectHub(t.getAttribute('data-hub-tab')));
    });
    selectHub('ankleshwar');
  }

  // 9. Instant Route & Vehicle Transit Estimator
  const estOrigin = document.getElementById('est-origin');
  const estDest = document.getElementById('est-dest');
  const estWeight = document.getElementById('est-weight');
  const modeButtons = document.querySelectorAll('[data-est-mode]');

  if (estOrigin && estDest && estWeight) {
    let activeMode = 'ftl';
    const ZONE_MAP = {
      // North
      Hissar: 'north', Delhi: 'north', Chandigarh: 'north', Ludhiana: 'north', Jammu: 'north',
      Gurgaon: 'north', Noida: 'north', Ghaziabad: 'north', Faridabad: 'north', Panipat: 'north',
      Bhiwadi: 'north', Khushkhera: 'north', Dadri: 'north', Jaipur: 'north', Jodhpur: 'north', Lucknow: 'north',
      // West
      Ahmedabad: 'west', Ankleshwar: 'west', Aslali: 'west', Bhavnagar: 'west', Dahej: 'west',
      Gandhinagar: 'west', Rajkot: 'west', Surat: 'west', Vadodara: 'west', Vapi: 'west',
      Bhiwandi: 'west', Mumbai: 'west', Pune: 'west',
      // South
      Bengaluru: 'south', Bellary: 'south', Chennai: 'south', Coimbatore: 'south', Hyderabad: 'south', Vijayawada: 'south',
      // East & Central
      Kolkata: 'east', Raipur: 'central', Indore: 'central', Nagpur: 'central',
    };
    const VEHICLE_MAP = {
      '1': 'LCV 14 ft • up to 3.5 MT',
      '5': 'Medium Truck 17–19 ft • 5–7 MT',
      '9': '20 ft Closed Container • 9 MT',
      '15': '24 ft / 32 ft SXL • 15 MT',
      '21': '32 ft MXL Multi-Axle • 18–21 MT',
    };

    const computeEstimate = () => {
      const o = estOrigin.value;
      const d = estDest.value;
      const w = estWeight.value;
      const zo = ZONE_MAP[o] || 'north';
      const zd = ZONE_MAP[d] || 'west';
      const pair = [zo, zd].sort().join('-');

      let corridor = 'PAN-India National Highway Network';
      let transit = '3–4 Days';

      if (o === d) {
        corridor = 'Local / Intra-City Dispatch';
        transit = 'Same Day (6–12 Hours)';
      } else if (zo === zd) {
        if (zo === 'north') corridor = 'North India Highway Network (NH-44 / NH-9)';
        else if (zo === 'west') corridor = 'West India Industrial Belt (NH-48)';
        else if (zo === 'south') corridor = 'South India Corridor (NH-44 / NH-48 / NH-16)';
        else corridor = 'Central & East India Corridor (NH-53 / NH-52)';
        transit = activeMode === 'express' ? '12–24 Hours' : activeMode === 'ftl' ? '1–2 Days' : '2–3 Days';
      } else if (pair === 'north-west') {
        corridor = 'NH-48 North–West Express Line';
        transit = activeMode === 'express' ? '36–48 Hours' : activeMode === 'ftl' ? '2–3 Days' : '3–5 Days';
      } else if (pair === 'central-north' || pair === 'central-west') {
        corridor = 'Central–National Freight Corridor (NH-52 / NH-53)';
        transit = activeMode === 'express' ? '36–48 Hours' : activeMode === 'ftl' ? '2–3 Days' : '3–4 Days';
      } else if (pair === 'central-south' || pair === 'south-west') {
        corridor = 'NH-48 / NH-44 West–South Corridor';
        transit = activeMode === 'express' ? '36–48 Hours' : activeMode === 'ftl' ? '2–3 Days' : '3–5 Days';
      } else if (pair === 'east-north' || pair === 'central-east') {
        corridor = 'NH-19 / NH-53 East–North Corridor';
        transit = activeMode === 'express' ? '2–3 Days' : activeMode === 'ftl' ? '3–4 Days' : '4–6 Days';
      } else if (pair === 'east-west') {
        corridor = 'NH-53 Trans-India East–West Line';
        transit = activeMode === 'express' ? '2–3 Days' : activeMode === 'ftl' ? '3–4 Days' : '5–6 Days';
      } else if (pair === 'north-south') {
        corridor = 'NH-44 PAN-India North–South Corridor';
        transit = activeMode === 'express' ? '3–4 Days' : activeMode === 'ftl' ? '4–5 Days' : '5–7 Days';
      } else if (pair === 'east-south') {
        corridor = 'NH-16 East Coast Freight Corridor';
        transit = activeMode === 'express' ? '2–3 Days' : activeMode === 'ftl' ? '3–4 Days' : '4–6 Days';
      }

      const vehicle = activeMode === 'ptl'
        ? 'Consolidated PTL Line-Haul'
        : (VEHICLE_MAP[w] || '20 ft Container • 9 MT');

      document.getElementById('est-route-out').textContent = `${o} → ${d}`;
      document.getElementById('est-transit-out').textContent = transit;
      document.getElementById('est-vehicle-out').textContent = vehicle;
      document.getElementById('est-corridor-out').textContent = corridor;

      const modeLabel = activeMode.toUpperCase();
      const msg = `Hi Integrated Logistics, I need a ${modeLabel} quote from ${o} to ${d} (Load tier: ${w === '1' ? 'Under 3.5 MT' : 'Up to ' + w + ' MT'}).`;
      const waBtn = document.getElementById('est-whatsapp-btn');
      if (waBtn) waBtn.href = `https://wa.me/918295048698?text=${encodeURIComponent(msg)}`;
      const qBtn = document.getElementById('est-quote-btn');
      if (qBtn) {
        qBtn.setAttribute('data-origin', o);
        qBtn.setAttribute('data-dest', d);
        qBtn.setAttribute('data-service', modeLabel);
        qBtn.setAttribute('data-note', `Service: ${modeLabel} | Load: ${vehicle} | Est. transit: ${transit}`);
      }
    };

    modeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeMode = btn.getAttribute('data-est-mode');
        modeButtons.forEach((b) => {
          b.classList.toggle('is-active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        computeEstimate();
      });
    });
    [estOrigin, estDest, estWeight].forEach((el) => el.addEventListener('change', computeEstimate));
    computeEstimate();
  }

  // 10. Interactive Fleet Specification Matrix
  const FLEET_DATA = {
    lcv: {
      title: '14 ft LCV Carrier',
      subtitle: 'Agile regional & city-feeder dispatch',
      img: 'images/ptl-cargo.jpg',
      payload: '3.5 MT',
      dims: '14 × 6 × 6 ft',
      body: 'Closed / Open',
      desc: 'Ideal for fast FMCG replenishment, spare parts, urban godown drops, and short-haul industrial runs across NCR and Gujarat.',
    },
    med: {
      title: '17–19 ft Freight Truck',
      subtitle: 'Versatile mid-weight corridor workhorse',
      img: 'images/fleet-lineup.jpg',
      payload: '7 MT',
      dims: '19 × 6.5 × 7 ft',
      body: 'Tarped / Closed',
      desc: 'Balanced capacity for retail distribution, packaged chemicals, machinery components, and scheduled branch-to-branch movement.',
    },
    c20: {
      title: '20 ft Closed Container',
      subtitle: 'Weather-proof high-security transit',
      img: 'images/hero-highway.jpg',
      payload: '9 MT',
      dims: '20 × 7 × 7.5 ft',
      body: 'Sealed Steel',
      desc: 'Built for pharmaceuticals, electronics, high-value retail, and moisture-sensitive cargo demanding sealed door-to-door protection.',
    },
    mxl: {
      title: '32 ft SXL / MXL Container',
      subtitle: 'Heavy multi-axle PAN-India line-haul',
      img: 'images/hub-control.jpg',
      payload: '18–21 MT',
      dims: '32 × 8 × 8.5 ft',
      body: 'Single / Multi-Axle',
      desc: 'Engineered for high-volume plant dispatches, automotive OEM loads, and full-scale factory-to-warehouse supply chains.',
    },
  };

  const fleetButtons = document.querySelectorAll('[data-fleet]');
  const fleetBody = document.getElementById('fleet-showcase-body');
  if (fleetButtons.length > 0 && fleetBody) {
    fleetButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-fleet');
        const f = FLEET_DATA[key];
        if (!f) return;
        fleetButtons.forEach((b) => {
          b.classList.toggle('is-active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        document.getElementById('fleet-img').src = f.img;
        document.getElementById('fleet-img').alt = f.title;
        document.getElementById('fleet-title').textContent = f.title;
        document.getElementById('fleet-sub').textContent = f.subtitle;
        document.getElementById('fleet-payload').textContent = f.payload;
        document.getElementById('fleet-dims').textContent = f.dims;
        document.getElementById('fleet-body-type').textContent = f.body;
        document.getElementById('fleet-desc').textContent = f.desc;
        const bookBtn = document.getElementById('fleet-book-btn');
        if (bookBtn) bookBtn.setAttribute('data-note', `Vehicle request: ${f.title} (${f.payload})`);
        fleetBody.classList.remove('is-switching');
        void fleetBody.offsetWidth;
        fleetBody.classList.add('is-switching');
      });
    });
  }

  // 11. Interactive Digital Business Card flip
  document.querySelectorAll('.biz-card').forEach((card) => {
    card.addEventListener('click', () => card.classList.toggle('is-flipped'));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.classList.toggle('is-flipped');
      }
    });
  });

  // 12. Network Zone Filters
  const zoneButtons = document.querySelectorAll('[data-zone-filter]');
  const zoneGroups = document.querySelectorAll('[data-zone-group]');
  if (zoneButtons.length > 0 && zoneGroups.length > 0) {
    zoneButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const zone = btn.getAttribute('data-zone-filter');
        zoneButtons.forEach((b) => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        zoneGroups.forEach((group) => {
          const match = zone === 'all' || group.getAttribute('data-zone-group') === zone;
          group.classList.toggle('is-hidden', !match);
        });
      });
    });
  }

  // 13. Live City Search
  const citySearch = document.getElementById('city-search');
  if (citySearch) {
    const cityChips = Array.from(document.querySelectorAll('#city-cloud .chip'));
    const emptyMsg = document.getElementById('city-empty');
    citySearch.addEventListener('input', () => {
      const q = citySearch.value.trim().toLowerCase();
      let visibleCount = 0;
      cityChips.forEach((chip) => {
        const match = chip.textContent.toLowerCase().includes(q);
        chip.classList.toggle('is-hidden', !match);
        if (match) visibleCount += 1;
      });
      if (emptyMsg) emptyMsg.style.display = visibleCount === 0 ? 'block' : 'none';
    });
  }

  // 14. Gallery Category Filter + Lightbox
  const galleryButtons = document.querySelectorAll('[data-gallery-filter]');
  const galleryCards = Array.from(document.querySelectorAll('.gallery-card'));
  const lightbox = document.getElementById('lightbox');

  if (galleryButtons.length > 0 && galleryCards.length > 0) {
    galleryButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-gallery-filter');
        galleryButtons.forEach((b) => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        galleryCards.forEach((card) => {
          const match = cat === 'all' || card.getAttribute('data-category') === cat;
          card.classList.toggle('is-hidden', !match);
        });
      });
    });
  }

  if (lightbox && galleryCards.length > 0) {
    const lbImg = document.getElementById('lightbox-img');
    const lbCap = document.getElementById('lightbox-caption');
    const lbClose = lightbox.querySelector('.lightbox-close');
    const lbPrev = lightbox.querySelector('.lightbox-prev');
    const lbNext = lightbox.querySelector('.lightbox-next');
    let currentIndex = 0;

    const getVisibleCards = () => galleryCards.filter((c) => !c.classList.contains('is-hidden'));
    const showSlide = (idx) => {
      const items = getVisibleCards();
      if (items.length === 0) return;
      currentIndex = (idx + items.length) % items.length;
      const card = items[currentIndex];
      lbImg.src = card.getAttribute('data-full') || card.querySelector('img').src;
      lbImg.alt = card.getAttribute('data-caption') || 'Gallery image';
      lbCap.textContent = card.getAttribute('data-caption') || '';
    };
    const openLb = (card) => {
      currentIndex = Math.max(0, getVisibleCards().indexOf(card));
      showSlide(currentIndex);
      lightbox.classList.add('active');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (lbClose) lbClose.focus();
    };
    const closeLb = () => {
      lightbox.classList.remove('active');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };

    galleryCards.forEach((card) => card.addEventListener('click', () => openLb(card)));
    if (lbClose) lbClose.addEventListener('click', closeLb);
    if (lbPrev) lbPrev.addEventListener('click', (e) => { e.stopPropagation(); showSlide(currentIndex - 1); });
    if (lbNext) lbNext.addEventListener('click', (e) => { e.stopPropagation(); showSlide(currentIndex + 1); });
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLb(); });
    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('active')) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') showSlide(currentIndex - 1);
      if (e.key === 'ArrowRight') showSlide(currentIndex + 1);
    });
  }

  // 15. Contact Page Form Handler (connected to Google Apps Script)
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    wireInquiryForm(contactForm, document.getElementById('form-success'), 'Contact Page Form');
  }
});
