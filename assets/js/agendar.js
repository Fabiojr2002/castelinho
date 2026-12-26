/**
 * ==========================================================================
 * ACADEMIA CASTELINHO - SISTEMA DE AGENDAMENTO DE AULA EXPERIMENTAL
 * Creative Interaction & Booking Flow Engine (Vanilla ES6+)
 * ==========================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. INICIALIZAÇÃO DOS ÍCONES VETORIAIS
  if (window.lucide) {
    window.lucide.createIcons();
  }

  // 2. INICIALIZAÇÃO DO LENIS SMOOTH SCROLL (APENAS DESKTOP) + HEADER SCROLL
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 991;
  let lenis = null;

  const updateHeaderOnScroll = () => {
    const header = document.getElementById('site-header');
    if (header) {
      if (window.scrollY > 30) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    }
  };

  if (!isTouchDevice && typeof Lenis !== 'undefined') {
    lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      smoothWheel: true
    });

    lenis.on('scroll', updateHeaderOnScroll);

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
  } else {
    window.addEventListener('scroll', updateHeaderOnScroll, { passive: true });
  }
  updateHeaderOnScroll();

  // 2.1 MENU MOBILE INTERATIVO (HAMBÚRGUER / GAVETA DE NAVEGAÇÃO)
  const mobileToggle = document.getElementById('mobile-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const mobileLinks = document.querySelectorAll('.mobile-nav-link');

  const openMobileMenu = () => {
    if (!mobileToggle || !mobileDrawer) return;
    mobileToggle.classList.add('active');
    mobileToggle.setAttribute('aria-expanded', 'true');
    mobileDrawer.classList.add('open');
    mobileDrawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };

  const closeMobileMenu = () => {
    if (!mobileToggle || !mobileDrawer) return;
    mobileToggle.classList.remove('active');
    mobileToggle.setAttribute('aria-expanded', 'false');
    mobileDrawer.classList.remove('open');
    mobileDrawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      if (mobileDrawer.classList.contains('open')) {
        closeMobileMenu();
      } else {
        openMobileMenu();
      }
    });

    mobileLinks.forEach((link) => {
      link.addEventListener('click', closeMobileMenu);
    });

    document.addEventListener('click', (e) => {
      if (
        mobileDrawer.classList.contains('open') &&
        !mobileDrawer.contains(e.target) &&
        !mobileToggle.contains(e.target)
      ) {
        closeMobileMenu();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileDrawer.classList.contains('open')) {
        closeMobileMenu();
      }
    });
  }

  // 3. ESTADO DO AGENDAMENTO (REACTIVE STATE OBJECT — SEM PRÉ-SELEÇÃO AUTOMÁTICA)
  const bookingState = {
    step: 1,
    modality: null,
    date: null, // Objeto Date selecionado explicitamente pelo usuário
    timeSlot: null, // Horário selecionado explicitamente pelo usuário
    shift: 'all',
    client: {
      name: '',
      phone: '',
      level: 'iniciante',
      notes: '',
      reminder: true
    },
    bookingCode: ''
  };

  // Mapeamento de Modalidades e Kits
  const modalitiesData = {
    'natacao-adulto': {
      name: 'Natação Adulto',
      icon: 'waves',
      pack: ['Touca de natação', 'Traje de banho (sunga/maiô)', 'Óculos de natação', 'Toalha de banho']
    },
    'natacao-infantil': {
      name: 'Natação Infantil (3 a 12 anos)',
      icon: 'smile',
      pack: ['Touca de natação', 'Traje de banho infantil', 'Óculos e toalha', 'Documento do responsável']
    },
    'natacao-bebe': {
      name: 'Natação para Bebês (6m a 3 anos)',
      icon: 'baby',
      pack: ['Fralda especial para água', 'Traje de banho do bebê e do acompanhante', 'Toalha macia', 'Piscina aquecida a 32°C']
    },
    'hidroginastica': {
      name: 'Hidroginástica',
      icon: 'activity',
      pack: ['Touca de natação', 'Maiô ou bermuda apropriada', 'Toalha ou roupão', 'Garrafinha de água']
    },
    'musculacao': {
      name: 'Musculação & Treino de Força',
      icon: 'dumbbell',
      pack: ['Tênis esportivo apropriado', 'Roupa confortável de treino', 'Toalhinha de treino', 'Garrafa de água']
    },
    'coletivas-ritmos': {
      name: 'Aulas Coletivas & Ritmos',
      icon: 'flame',
      pack: ['Tênis confortável', 'Roupa de ginástica leve', 'Muita disposição', 'Garrafa de hidratação']
    }
  };

  // 4. ELEMENTOS DO DOM
  const stepIndicators = document.querySelectorAll('.step-indicator');
  const stepSections = document.querySelectorAll('.step-section');
  const modalityCards = document.querySelectorAll('.modality-select-card');
  const timeSlotCards = document.querySelectorAll('.time-slot-card');
  const shiftTabBtns = document.querySelectorAll('.shift-tab-btn');

  // Elementos do Ticket Resumo
  const bookingMainGrid = document.querySelector('.booking-main-grid');
  const ticketModality = document.getElementById('ticket-modality');
  const ticketDate = document.getElementById('ticket-date');
  const ticketTime = document.getElementById('ticket-time');
  const ticketPackList = document.getElementById('ticket-pack-list');
  const ticketIcon = document.getElementById('ticket-icon');
  const ticketStudentRow = document.getElementById('ticket-student-row');
  const ticketStudentValue = document.getElementById('ticket-student-value');

  // Formulário e Inputs
  const inputName = document.getElementById('booking-name');
  const inputPhone = document.getElementById('booking-phone');
  const selectLevel = document.getElementById('booking-level');
  const inputNotes = document.getElementById('booking-notes');
  const checkReminder = document.getElementById('booking-reminder');
  const step1ValidationAlert = document.getElementById('step1-validation-alert');
  const step1ValidationText = document.getElementById('step1-validation-text');
  const step2ValidationAlert = document.getElementById('step2-validation-alert');
  const step2ValidationText = document.getElementById('step2-validation-text');
  const step3ValidationAlert = document.getElementById('step3-validation-alert');
  const step3ValidationText = document.getElementById('step3-validation-text');
  const step4ValidationAlert = document.getElementById('step4-validation-alert');
  const step4ValidationText = document.getElementById('step4-validation-text');

  // Botões de Navegação dos Steps
  const btnNextStep1 = document.getElementById('btn-next-step1');
  const btnPrevStep2 = document.getElementById('btn-prev-step2');
  const btnNextStep2 = document.getElementById('btn-next-step2');
  const btnPrevStep3 = document.getElementById('btn-prev-step3');
  const btnNextStep3 = document.getElementById('btn-next-step3');
  const btnPrevStep4 = document.getElementById('btn-prev-step4');
  const btnNextStep4 = document.getElementById('btn-next-step4');
  const btnSubmitBooking = document.getElementById('btn-submit-booking');
  const btnTicketCta = document.getElementById('btn-ticket-cta');
  const btnEditFromSummary = document.getElementById('btn-edit-from-summary');

  // Modal Dialog
  const successModal = document.getElementById('dialog-booking-success');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const btnOpenWhatsapp = document.getElementById('btn-whatsapp-confirm');
  const btnDownloadIcs = document.getElementById('btn-download-ics');

  // 5. NAVEGAÇÃO DE PASSOS (STEPPER / MOBILE APP-TAB WIZARD LOGIC)
  const stepNames = {
    1: 'Modalidade',
    2: 'Escolha a Data',
    3: 'Horário',
    4: 'Seus Dados',
    5: 'Resumo & Confirmação'
  };

  let isSummaryStepUnlocked = false;

  const isMobileWizard = () => window.innerWidth <= 991;
  const mobileStepCounter = document.getElementById('mobile-step-counter');
  const mobileStepActiveName = document.getElementById('mobile-step-active-name');
  const mobileProgressFill = document.getElementById('mobile-progress-fill');

  const stepAlertsMap = {
    1: { box: step1ValidationAlert, text: step1ValidationText },
    2: { box: step2ValidationAlert, text: step2ValidationText },
    3: { box: step3ValidationAlert, text: step3ValidationText },
    4: { box: step4ValidationAlert, text: step4ValidationText }
  };

  function clearStepValidation(stepNum) {
    if (stepNum) {
      const entry = stepAlertsMap[stepNum];
      if (entry && entry.box) entry.box.hidden = true;
      if (stepNum === 4) {
        if (inputName) inputName.classList.remove('field-invalid');
        if (inputPhone) inputPhone.classList.remove('field-invalid');
      }
      return;
    }
    Object.values(stepAlertsMap).forEach(({ box }) => {
      if (box) box.hidden = true;
    });
    if (inputName) inputName.classList.remove('field-invalid');
    if (inputPhone) inputPhone.classList.remove('field-invalid');
  }

  function showStepValidation(stepNum, message, targetEl = null) {
    const entry = stepAlertsMap[stepNum];
    if (entry) {
      if (entry.text && message) entry.text.textContent = message;
      if (entry.box) entry.box.hidden = false;
    }
    if (stepNum === 4) {
      if (inputName) inputName.classList.remove('field-invalid');
      if (inputPhone) inputPhone.classList.remove('field-invalid');
    }
    if (targetEl) {
      if (stepNum === 4 && (targetEl === inputName || targetEl === inputPhone)) {
        targetEl.classList.add('field-invalid');
        targetEl.focus();
      }
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (entry && entry.box) {
      entry.box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  function clearStep4Validation() {
    clearStepValidation(4);
  }

  function showStep4Validation(message, fieldToFocus) {
    showStepValidation(4, message, fieldToFocus);
  }

  function hasModalitySelected() {
    return Boolean(bookingState.modality && bookingState.modality.id);
  }

  function hasDateSelected() {
    return Boolean(bookingState.date instanceof Date && !Number.isNaN(bookingState.date.getTime()));
  }

  function hasTimeSelected() {
    return Boolean(bookingState.timeSlot && String(bookingState.timeSlot).trim());
  }

  function syncStepLocks() {
    const stepUnlocked = {
      1: true,
      2: hasModalitySelected(),
      3: hasModalitySelected() && hasDateSelected(),
      4: hasModalitySelected() && hasDateSelected() && hasTimeSelected(),
      5: hasModalitySelected() && hasDateSelected() && hasTimeSelected() && isSummaryStepUnlocked
    };

    if (!stepUnlocked[4]) {
      isSummaryStepUnlocked = false;
      stepUnlocked[5] = false;
    }

    stepIndicators.forEach((ind) => {
      const step = parseInt(ind.getAttribute('data-step'), 10);
      const unlocked = Boolean(stepUnlocked[step]);
      if (unlocked) {
        ind.disabled = false;
        ind.removeAttribute('aria-disabled');
        ind.classList.remove('step-locked');
      } else {
        ind.disabled = true;
        ind.setAttribute('aria-disabled', 'true');
        ind.classList.add('step-locked');
      }
    });
  }

  function syncSummaryStepLock(unlocked) {
    isSummaryStepUnlocked = Boolean(unlocked);
    syncStepLocks();
  }

  function clearSelectedTimeSlot() {
    bookingState.timeSlot = null;
    timeSlotCards.forEach((s) => s.classList.remove('selected'));
    syncSummaryStepLock(false);
  }

  function validateBookingBeforeSummary({ showError = true } = {}) {
    if (!hasModalitySelected()) {
      if (showError) showStepValidation(1, 'Selecione uma modalidade acima para continuar.');
      return false;
    }
    if (!hasDateSelected()) {
      if (showError) showStepValidation(2, 'Escolha uma data no calendário ou atalho acima para continuar.');
      return false;
    }
    if (!hasTimeSelected()) {
      if (showError) showStepValidation(3, 'Selecione um horário disponível acima para continuar.');
      return false;
    }

    const name = inputName ? inputName.value.trim() : '';
    const phoneDigits = inputPhone ? inputPhone.value.replace(/\D/g, '') : '';

    if (name.length < 2) {
      if (showError) {
        showStep4Validation('Informe o nome completo do aluno(a) para liberar o resumo.', inputName);
      }
      return false;
    }

    if (phoneDigits.length < 10) {
      if (showError) {
        showStep4Validation('Informe um número de WhatsApp válido com DDD (ex: (11) 99999-9999).', inputPhone);
      }
      return false;
    }

    clearStep4Validation();
    return true;
  }

  function updateTicketStudentPreview() {
    if (!ticketStudentRow || !ticketStudentValue) return;
    const name = inputName ? inputName.value.trim() : '';
    const phone = inputPhone ? inputPhone.value.trim() : '';
    if (name || phone) {
      const parts = [];
      if (name) parts.push(name);
      if (phone) parts.push(phone);
      ticketStudentValue.textContent = parts.join(' • ');
      ticketStudentRow.hidden = false;
    } else {
      ticketStudentRow.hidden = true;
    }
  }

  function updateTicketCtaLabel(stepNumber) {
    if (!btnTicketCta) return;
    const isFinalConfirm = stepNumber === 5 || (!isMobileWizard() && stepNumber === 4);
    btnTicketCta.innerHTML = isFinalConfirm
      ? '<i data-lucide="check-circle-2"></i><span>Confirmar Agendamento Gratuito</span>'
      : '<i data-lucide="sparkles"></i><span>Garantir Minha Vaga Grátis</span>';
  }

  function pulseNextButton(btn) {
    if (!btn) return;
    btn.classList.remove('btn-pulse-ready');
    void btn.offsetWidth;
    btn.classList.add('btn-pulse-ready');
  }

  function updateMobileWizardHeader(stepNumber) {
    const totalSteps = isMobileWizard() ? 5 : 4;
    const clamped = Math.min(stepNumber, totalSteps);
    if (mobileStepCounter) {
      mobileStepCounter.textContent = `Etapa ${clamped} de ${totalSteps}`;
    }
    if (mobileStepActiveName) {
      mobileStepActiveName.textContent = stepNames[clamped] || '';
    }
    if (mobileProgressFill) {
      mobileProgressFill.style.width = `${(clamped / totalSteps) * 100}%`;
    }
  }

  function goToStep(stepNumber) {
    const maxStep = isMobileWizard() ? 5 : 4;
    if (stepNumber < 1 || stepNumber > maxStep) return;

    // Validações obrigatórias antes de avançar para etapas futuras
    if (stepNumber > 1 && !hasModalitySelected()) {
      if (bookingState.step !== 1) goToStep(1);
      showStepValidation(1, 'Selecione uma modalidade acima para continuar para a escolha da data.', document.querySelector('.modalities-select-grid'));
      return;
    }
    if (stepNumber > 2 && !hasDateSelected()) {
      if (bookingState.step !== 2) goToStep(2);
      showStepValidation(2, 'Escolha uma data no calendário ou atalho acima para continuar para o horário.', document.querySelector('.calendar-wrapper'));
      return;
    }
    if (stepNumber > 3 && !hasTimeSelected()) {
      if (bookingState.step !== 3) goToStep(3);
      showStepValidation(3, 'Selecione um horário disponível acima para continuar para os seus dados.', document.getElementById('time-slots-grid'));
      return;
    }
    if (stepNumber === 5) {
      if (!validateBookingBeforeSummary({ showError: true })) {
        syncSummaryStepLock(false);
        return;
      }
      syncSummaryStepLock(true);
      updateTicketStudentPreview();
      updateTicketSummary();
    }

    clearStepValidation();
    const prevStep = bookingState.step;
    const slideClass = stepNumber >= prevStep ? 'step-slide-next' : 'step-slide-prev';
    bookingState.step = stepNumber;

    // Controla visibilidade do Resumo no Mobile (somente na Etapa 5)
    if (bookingMainGrid) {
      bookingMainGrid.classList.toggle('is-mobile-step-5', stepNumber === 5);
    }

    // Atualiza indicadores visuais dos steps e travas sequenciais
    syncStepLocks();
    stepIndicators.forEach((indicator) => {
      const step = parseInt(indicator.getAttribute('data-step'), 10);
      indicator.classList.remove('active', 'completed');

      if (step === stepNumber) {
        indicator.classList.add('active');
      } else if (step < stepNumber) {
        indicator.classList.add('completed');
      }
    });

    // Atualiza barra de progresso estilo App Mobile e CTA do Ticket
    updateMobileWizardHeader(stepNumber);
    updateTicketCtaLabel(stepNumber);

    // Exibe a seção ativa com transição de aba lateral suave
    stepSections.forEach((section) => {
      const sectionStep = parseInt(section.getAttribute('data-step-section'), 10);
      section.classList.remove('step-slide-next', 'step-slide-prev');
      if (sectionStep === stepNumber) {
        section.classList.add('active', slideClass);
      } else {
        section.classList.remove('active');
      }
    });

    // Enquadra o topo do wizard na tela ao trocar de etapa no mobile (como uma nova aba limpa)
    if (window.innerWidth <= 991) {
      const card = document.querySelector('.booking-stepper-card');
      if (card) {
        const cardTop = card.getBoundingClientRect().top + (window.scrollY || window.pageYOffset) - 82;
        window.scrollTo({ top: Math.max(0, cardTop), behavior: 'smooth' });
      }
    }

    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  // Cliques nos cabeçalhos dos steps (só permite clicar em etapas já desbloqueadas sequencialmente)
  stepIndicators.forEach((ind) => {
    ind.addEventListener('click', () => {
      if (ind.disabled || ind.classList.contains('step-locked')) return;
      const targetStep = parseInt(ind.getAttribute('data-step'), 10);
      if (targetStep === 5) {
        if (isSummaryStepUnlocked && validateBookingBeforeSummary({ showError: true })) {
          goToStep(5);
        }
        return;
      }
      goToStep(targetStep);
    });
  });

  // Botões Próximo / Anterior
  if (btnNextStep1) btnNextStep1.addEventListener('click', () => goToStep(2));
  if (btnPrevStep2) btnPrevStep2.addEventListener('click', () => goToStep(1));
  if (btnNextStep2) btnNextStep2.addEventListener('click', () => goToStep(3));
  if (btnPrevStep3) btnPrevStep3.addEventListener('click', () => goToStep(2));
  if (btnNextStep3) btnNextStep3.addEventListener('click', () => goToStep(4));
  if (btnPrevStep4) btnPrevStep4.addEventListener('click', () => goToStep(3));
  if (btnNextStep4) {
    btnNextStep4.addEventListener('click', () => {
      goToStep(5);
    });
  }
  if (btnEditFromSummary) {
    btnEditFromSummary.addEventListener('click', () => goToStep(4));
  }

  if (btnTicketCta) {
    btnTicketCta.addEventListener('click', () => {
      if (isMobileWizard()) {
        if (bookingState.step === 5) {
          submitBookingForm();
        } else {
          goToStep(5);
        }
        return;
      }
      if (bookingState.step < 4) {
        goToStep(bookingState.step + 1);
      } else {
        submitBookingForm();
      }
    });
  }

  window.addEventListener('resize', () => {
    if (!isMobileWizard() && bookingState.step === 5) {
      goToStep(4);
    } else {
      updateMobileWizardHeader(bookingState.step);
      updateTicketCtaLabel(bookingState.step);
    }
  });

  // 6. PASSO 1: SELEÇÃO DE MODALIDADE
  modalityCards.forEach((card) => {
    card.addEventListener('click', () => {
      modalityCards.forEach((c) => c.classList.remove('selected'));
      card.classList.add('selected');

      const modalityId = card.getAttribute('data-modality');
      const modData = modalitiesData[modalityId] || modalitiesData['natacao-adulto'];

      bookingState.modality = {
        id: modalityId,
        name: modData.name,
        icon: modData.icon,
        pack: modData.pack
      };

      clearStepValidation(1);
      syncStepLocks();
      updateTicketSummary();
      pulseNextButton(btnNextStep1);
    });
  });

  // 7. PASSO 2: CALENDÁRIO INTERATIVO (VANILLA JS ENGINE)
  let currentMonthIndex = new Date().getMonth();
  let currentYear = new Date().getFullYear();

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const calMonthTitle = document.getElementById('cal-month-title');
  const calDaysGrid = document.getElementById('cal-days-grid');
  const calPrevBtn = document.getElementById('cal-prev-btn');
  const calNextBtn = document.getElementById('cal-next-btn');
  const quickDatePills = document.querySelectorAll('.quick-date-pill');

  function renderCalendar(month, year) {
    if (!calDaysGrid || !calMonthTitle) return;

    calMonthTitle.textContent = `${monthNames[month]} de ${year}`;
    calDaysGrid.innerHTML = '';

    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 (Domingo) a 6 (Sábado)
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Desativa botão prev se estiver no mês/ano atual
    if (year === today.getFullYear() && month <= today.getMonth()) {
      calPrevBtn.disabled = true;
    } else {
      calPrevBtn.disabled = false;
    }

    // Preenchimento de dias vazios antes do primeiro dia do mês
    for (let i = 0; i < firstDayIndex; i++) {
      const emptyCell = document.createElement('div');
      emptyCell.className = 'cal-day-cell empty';
      calDaysGrid.appendChild(emptyCell);
    }

    // Dias do mês
    for (let day = 1; day <= daysInMonth; day++) {
      const cellDate = new Date(year, month, day);
      cellDate.setHours(0, 0, 0, 0);

      const dayCell = document.createElement('button');
      dayCell.type = 'button';
      dayCell.className = 'cal-day-cell';
      dayCell.textContent = day;

      const dayOfWeek = cellDate.getDay(); // 0 = Domingo

      // Bloqueia domingos (academia fechada) e dias passados
      const isPast = cellDate < today;
      const isSunday = dayOfWeek === 0;

      if (isPast || isSunday) {
        dayCell.classList.add('disabled');
        dayCell.disabled = true;
        if (isSunday) {
          dayCell.title = 'Academia fechada aos domingos';
        } else {
          dayCell.title = 'Data anterior';
        }
      } else {
        // Marca hoje
        if (cellDate.getTime() === today.getTime()) {
          dayCell.classList.add('today');
        }

        // Verifica se é a data selecionada
        if (bookingState.date && bookingState.date.getTime() === cellDate.getTime()) {
          dayCell.classList.add('selected');
        }

        dayCell.addEventListener('click', () => {
          document.querySelectorAll('.cal-day-cell').forEach((c) => c.classList.remove('selected'));
          dayCell.classList.add('selected');

          // Desmarca quick pills
          quickDatePills.forEach((p) => p.classList.remove('active'));

          const prevDateTs = bookingState.date ? bookingState.date.getTime() : null;
          bookingState.date = new Date(cellDate);
          // Ao trocar de dia, exige nova escolha explícita de horário
          if (prevDateTs !== null && prevDateTs !== bookingState.date.getTime()) {
            clearSelectedTimeSlot();
          }
          clearStepValidation(2);
          syncTimeSlotAvailability();
          syncStepLocks();
          updateTicketSummary();
          pulseNextButton(btnNextStep2);
        });
      }

      calDaysGrid.appendChild(dayCell);
    }
  }

  // Navegação de mês
  if (calPrevBtn) {
    calPrevBtn.addEventListener('click', () => {
      currentMonthIndex--;
      if (currentMonthIndex < 0) {
        currentMonthIndex = 11;
        currentYear--;
      }
      renderCalendar(currentMonthIndex, currentYear);
    });
  }

  if (calNextBtn) {
    calNextBtn.addEventListener('click', () => {
      currentMonthIndex++;
      if (currentMonthIndex > 11) {
        currentMonthIndex = 0;
        currentYear++;
      }
      renderCalendar(currentMonthIndex, currentYear);
    });
  }

  // Atalhos Rápidos (Hoje, Amanhã, Próxima Segunda, Sábado)
  quickDatePills.forEach((pill) => {
    pill.addEventListener('click', () => {
      quickDatePills.forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');

      const type = pill.getAttribute('data-quick-date');
      const targetDate = new Date();
      targetDate.setHours(0, 0, 0, 0);

      if (type === 'today') {
        if (targetDate.getDay() === 0) {
          targetDate.setDate(targetDate.getDate() + 1); // se for domingo joga pra segunda
        }
      } else if (type === 'tomorrow') {
        targetDate.setDate(targetDate.getDate() + 1);
        if (targetDate.getDay() === 0) {
          targetDate.setDate(targetDate.getDate() + 1); // pula domingo
        }
      } else if (type === 'next-monday') {
        const day = targetDate.getDay();
        const diff = (8 - day) % 7 || 7;
        targetDate.setDate(targetDate.getDate() + diff);
      } else if (type === 'next-saturday') {
        const day = targetDate.getDay();
        const diff = (6 - day + 7) % 7 || 7;
        targetDate.setDate(targetDate.getDate() + diff);
      }

      const prevDateTs = bookingState.date ? bookingState.date.getTime() : null;
      currentMonthIndex = targetDate.getMonth();
      currentYear = targetDate.getFullYear();
      bookingState.date = new Date(targetDate);

      if (prevDateTs !== null && prevDateTs !== bookingState.date.getTime()) {
        clearSelectedTimeSlot();
      }
      clearStepValidation(2);
      syncTimeSlotAvailability();
      syncStepLocks();
      renderCalendar(currentMonthIndex, currentYear);
      updateTicketSummary();
      pulseNextButton(btnNextStep2);
    });
  });

  // Renderiza o calendário SEM pré-selecionar nenhuma data automaticamente
  renderCalendar(currentMonthIndex, currentYear);

  // 8. PASSO 3: HORÁRIOS & FILTROS DE TURNO (COM VALIDAÇÃO DE SÁBADO 08h-14h E HORÁRIOS ENCERRADOS HOJE)
  function syncTimeSlotAvailability() {
    const now = new Date();
    const todayZero = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const isSelectedToday = hasDateSelected() && bookingState.date.getTime() === todayZero.getTime();
    const isSaturday = hasDateSelected() && bookingState.date.getDay() === 6;

    timeSlotCards.forEach((card) => {
      const timeStr = card.getAttribute('data-time') || '00:00';
      const [hStr, mStr] = timeStr.split(':');
      const h = parseInt(hStr, 10);
      const mins = h * 60 + parseInt(mStr || '0', 10);
      const badge = card.querySelector('.slot-status-badge');
      if (badge && !badge.dataset.origText) {
        badge.dataset.origText = badge.textContent;
      }

      const closedSat = isSaturday && (h < 8 || h >= 14);
      const passedToday = isSelectedToday && mins <= nowMinutes + 30;
      const disabled = closedSat || passedToday;

      card.classList.toggle('disabled', disabled);
      card.setAttribute('aria-disabled', disabled ? 'true' : 'false');
      if (badge) {
        badge.textContent = closedSat ? 'Fechado (Sáb)' : (passedToday ? 'Encerrado' : (badge.dataset.origText || 'Vagas Abertas'));
      }
      if (disabled && bookingState.timeSlot === timeStr) {
        clearSelectedTimeSlot();
      }
    });
  }

  shiftTabBtns.forEach((tab) => {
    tab.addEventListener('click', () => {
      shiftTabBtns.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');

      const shift = tab.getAttribute('data-shift');
      bookingState.shift = shift;

      let selectedStillVisible = false;
      timeSlotCards.forEach((card) => {
        const cardShift = card.getAttribute('data-shift');
        const visible = shift === 'all' || cardShift === shift;
        card.style.display = visible ? 'flex' : 'none';
        if (visible && bookingState.timeSlot && card.getAttribute('data-time') === bookingState.timeSlot) {
          selectedStillVisible = true;
        }
      });

      // Ao trocar de turno, limpa horário selecionado se não pertencer à nova lista
      if (bookingState.timeSlot && !selectedStillVisible) {
        clearSelectedTimeSlot();
        updateTicketSummary();
      }
    });
  });

  timeSlotCards.forEach((slot) => {
    slot.addEventListener('click', () => {
      if (slot.classList.contains('disabled')) return;
      timeSlotCards.forEach((s) => s.classList.remove('selected'));
      slot.classList.add('selected');

      const timeVal = slot.getAttribute('data-time');
      bookingState.timeSlot = timeVal;

      clearStepValidation(3);
      syncStepLocks();
      updateTicketSummary();
      pulseNextButton(btnNextStep3);
    });
  });
  syncTimeSlotAvailability();

  // 9. PASSO 4: MÁSCARA DE TELEFONE E ATUALIZAÇÃO DOS CAMPOS
  const handlePersonalFieldsChange = () => {
    clearStep4Validation();
    updateTicketStudentPreview();
    const isValid = validateBookingBeforeSummary({ showError: false });
    if (!isValid && isSummaryStepUnlocked) {
      syncSummaryStepLock(false);
    }
  };

  if (inputName) {
    inputName.addEventListener('input', handlePersonalFieldsChange);
  }

  if (inputPhone) {
    inputPhone.addEventListener('input', (e) => {
      let val = e.target.value.replace(/\D/g, '');
      if (val.length > 11) val = val.slice(0, 11);

      if (val.length > 6) {
        val = `(${val.slice(0, 2)}) ${val.slice(2, 7)}-${val.slice(7)}`;
      } else if (val.length > 2) {
        val = `(${val.slice(0, 2)}) ${val.slice(2)}`;
      } else if (val.length > 0) {
        val = `(${val}`;
      }
      e.target.value = val;
      handlePersonalFieldsChange();
    });
  }

  // 10. ATUALIZAÇÃO DO VOUCHER / TICKET RESUMO & RESUMO COMPACTO MOBILE
  function updateTicketSummary() {
    if (ticketModality) {
      if (hasModalitySelected()) {
        ticketModality.textContent = bookingState.modality.name;
        ticketModality.classList.remove('is-placeholder');
      } else {
        ticketModality.textContent = 'A escolher';
        ticketModality.classList.add('is-placeholder');
      }
    }

    if (ticketDate) {
      if (hasDateSelected()) {
        const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
        const formatted = bookingState.date.toLocaleDateString('pt-BR', options);
        ticketDate.textContent = formatted.charAt(0).toUpperCase() + formatted.slice(1);
        ticketDate.classList.remove('is-placeholder');
      } else {
        ticketDate.textContent = 'A escolher';
        ticketDate.classList.add('is-placeholder');
      }
    }

    if (ticketTime) {
      if (hasTimeSelected()) {
        ticketTime.textContent = `${bookingState.timeSlot}h (Duração: ~50min)`;
        ticketTime.classList.remove('is-placeholder');
      } else {
        ticketTime.textContent = 'A escolher';
        ticketTime.classList.add('is-placeholder');
      }
    }

    if (ticketIcon) {
      ticketIcon.setAttribute('data-lucide', hasModalitySelected() ? bookingState.modality.icon : 'layers');
    }

    // Atualiza resumo compacto de 1 linha no topo do Wizard Mobile
    const mlsMod = document.getElementById('mls-modality');
    const mlsDate = document.getElementById('mls-date');
    const mlsTime = document.getElementById('mls-time');

    if (mlsMod) {
      if (hasModalitySelected()) {
        const shortName = bookingState.modality.name.split(' (')[0];
        mlsMod.innerHTML = `<i data-lucide="${bookingState.modality.icon || 'waves'}"></i><span>${shortName}</span>`;
      } else {
        mlsMod.innerHTML = '<i data-lucide="layers"></i><span>A escolher</span>';
      }
    }

    if (mlsDate) {
      if (hasDateSelected()) {
        const dd = String(bookingState.date.getDate()).padStart(2, '0');
        const mm = String(bookingState.date.getMonth() + 1).padStart(2, '0');
        mlsDate.innerHTML = `<i data-lucide="calendar"></i><span>${dd}/${mm}</span>`;
      } else {
        mlsDate.innerHTML = '<i data-lucide="calendar"></i><span>A escolher</span>';
      }
    }

    if (mlsTime) {
      if (hasTimeSelected()) {
        mlsTime.innerHTML = `<i data-lucide="clock"></i><span>${bookingState.timeSlot}h</span>`;
      } else {
        mlsTime.innerHTML = '<i data-lucide="clock"></i><span>A escolher</span>';
      }
    }

    if (ticketPackList) {
      ticketPackList.innerHTML = '';
      if (hasModalitySelected() && bookingState.modality.pack) {
        bookingState.modality.pack.forEach((item) => {
          const li = document.createElement('li');
          li.innerHTML = `<i data-lucide="check-circle-2"></i> <span>${item}</span>`;
          ticketPackList.appendChild(li);
        });
      } else {
        const li = document.createElement('li');
        li.innerHTML = '<i data-lucide="info"></i> <span>Selecione uma modalidade para ver o que levar</span>';
        ticketPackList.appendChild(li);
      }
    }

    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  // 11. FAQ ACCORDION INTERATIVO
  const faqItems = document.querySelectorAll('.faq-accordion-item');
  faqItems.forEach((item) => {
    const btn = item.querySelector('.faq-question-btn');
    if (btn) {
      btn.addEventListener('click', () => {
        const isOpen = item.classList.contains('active');
        // Fecha outros
        faqItems.forEach((other) => other.classList.remove('active'));
        if (!isOpen) {
          item.classList.add('active');
        }
      });
    }
  });

  // 12. ENVIO E CONFIRMAÇÃO DO AGENDAMENTO
  function generateBookingCode() {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    return `CAST-EXP-${randomNum}`;
  }

  function submitBookingForm() {
    if (!hasModalitySelected()) {
      goToStep(1);
      showStepValidation(1, 'Selecione uma modalidade acima antes de confirmar seu agendamento.', document.querySelector('.modalities-select-grid'));
      return;
    }
    if (!hasDateSelected()) {
      goToStep(2);
      showStepValidation(2, 'Escolha uma data no calendário antes de confirmar seu agendamento.', document.querySelector('.calendar-wrapper'));
      return;
    }
    if (!hasTimeSelected()) {
      goToStep(3);
      showStepValidation(3, 'Selecione um horário disponível antes de confirmar seu agendamento.', document.getElementById('time-slots-grid'));
      return;
    }
    if (!validateBookingBeforeSummary({ showError: true })) {
      if (bookingState.step !== 4) {
        goToStep(4);
        validateBookingBeforeSummary({ showError: true });
      }
      return;
    }

    const name = inputName ? inputName.value.trim() : '';
    const phone = inputPhone ? inputPhone.value.trim() : '';
    const level = selectLevel ? selectLevel.value : 'Iniciante';
    const notes = inputNotes ? inputNotes.value.trim() : 'Nenhuma';
    const reminder = checkReminder ? checkReminder.checked : true;

    bookingState.client = { name, phone, level, notes, reminder };
    bookingState.bookingCode = generateBookingCode();

    // Atualiza modal de sucesso
    const modalCode = document.getElementById('modal-booking-code');
    const modalClientName = document.getElementById('modal-client-name');
    const modalModality = document.getElementById('modal-modality');
    const modalDateTime = document.getElementById('modal-datetime');

    if (modalCode) modalCode.textContent = bookingState.bookingCode;
    if (modalClientName) modalClientName.textContent = name;
    if (modalModality) modalModality.textContent = bookingState.modality.name;

    if (modalDateTime && bookingState.date) {
      const options = { weekday: 'short', day: '2-digit', month: '2-digit' };
      const dateFormatted = bookingState.date.toLocaleDateString('pt-BR', options);
      modalDateTime.textContent = `${dateFormatted} às ${bookingState.timeSlot}h`;
    }

    // Salva no localStorage para sincronização com o painel da recepção
    try {
      const STORAGE_KEY = 'castelinho_bookings';
      const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      const y = bookingState.date.getFullYear();
      const m = String(bookingState.date.getMonth() + 1).padStart(2, '0');
      const d = String(bookingState.date.getDate()).padStart(2, '0');
      const isoDate = `${y}-${m}-${d}`;

      const hour = parseInt(bookingState.timeSlot.split(':')[0], 10);
      let shift = 'morning';
      if (hour >= 12 && hour < 18) shift = 'afternoon';
      if (hour >= 18) shift = 'evening';

      const newRecord = {
        id: bookingState.bookingCode,
        name: bookingState.client.name,
        phone: bookingState.client.phone,
        modality: bookingState.modality.name,
        modalityId: bookingState.modality.id,
        icon: bookingState.modality.icon,
        date: isoDate,
        time: bookingState.timeSlot,
        shift: shift,
        level: bookingState.client.level,
        instructor: 'Prof. da Turma',
        notes: bookingState.client.notes,
        status: 'pending'
      };

      existing.unshift(newRecord);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
    } catch (err) {
      console.warn('Erro ao salvar no localStorage', err);
    }

    // Configura o Link do WhatsApp com mensagem pronta
    setupWhatsAppButton();

    // Abre o Dialog Nativo
    if (successModal && typeof successModal.showModal === 'function') {
      successModal.showModal();
    } else if (successModal) {
      successModal.setAttribute('open', '');
    }

    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  if (btnSubmitBooking) {
    btnSubmitBooking.addEventListener('click', (e) => {
      e.preventDefault();
      submitBookingForm();
    });
  }

  if (btnCloseModal && successModal) {
    btnCloseModal.addEventListener('click', () => {
      if (typeof successModal.close === 'function') {
        successModal.close();
      } else {
        successModal.removeAttribute('open');
      }
    });
  }

  // 13. INTEGRAÇÃO WHATSAPP COM TEXTO FORMATADO
  function setupWhatsAppButton() {
    if (!btnOpenWhatsapp) return;

    const dateStr = bookingState.date ? bookingState.date.toLocaleDateString('pt-BR') : '';
    const msg = 
`*AGENDAMENTO DE AULA EXPERIMENTAL GRATUITA* 🏊⚡
*Código:* ${bookingState.bookingCode}

👤 *Nome do Aluno:* ${bookingState.client.name}
🏊 *Modalidade:* ${bookingState.modality.name}
📅 *Data Escolhida:* ${dateStr}
⏰ *Horário:* ${bookingState.timeSlot}h
🎯 *Nível de Experiência:* ${bookingState.client.level}
📝 *Observações:* ${bookingState.client.notes || 'Sem restrições'}
📱 *WhatsApp do Aluno:* ${bookingState.client.phone}

_Olá equipe Castelinho! Agendei minha aula experimental pelo site oficial e gostaria de confirmar minha vaga na recepção._`;

    const encodedMsg = encodeURIComponent(msg);
    // WhatsApp oficial da Academia Castelinho
    btnOpenWhatsapp.href = `https://wa.me/5511996441498?text=${encodedMsg}`;
  }

  // 14. GERADOR DE ARQUIVO .ICS (CALENDÁRIO / GOOGLE / APPLE)
  if (btnDownloadIcs) {
    btnDownloadIcs.addEventListener('click', (e) => {
      e.preventDefault();
      if (!bookingState.date) return;

      const year = bookingState.date.getFullYear();
      const month = String(bookingState.date.getMonth() + 1).padStart(2, '0');
      const day = String(bookingState.date.getDate()).padStart(2, '0');
      const [hours, minutes] = bookingState.timeSlot.split(':');

      const dtStart = `${year}${month}${day}T${hours.padStart(2, '0')}${minutes.padStart(2, '0')}00`;
      
      // Duração 1h
      const endHour = String(parseInt(hours, 10) + 1).padStart(2, '0');
      const dtEnd = `${year}${month}${day}T${endHour}${minutes.padStart(2, '0')}00`;

      const icsContent = 
`BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Academia Castelinho//Aula Experimental//PT
CALSCALE:GREGORIAN
BEGIN:VEVENT
SUMMARY:Aula Experimental: ${bookingState.modality.name} - Academia Castelinho
DESCRIPTION:Sua aula experimental gratuita na Academia Castelinho.\\nCódigo: ${bookingState.bookingCode}\\nModalidade: ${bookingState.modality.name}\\nO que levar: ${bookingState.modality.pack.join(', ')}
LOCATION:Av. Maria Cursi, 306 - Cidade São Mateus, São Paulo - SP, CEP: 03962-000
DTSTART:${dtStart}
DTEND:${dtEnd}
STATUS:CONFIRMED
END:VEVENT
END:VCALENDAR`;

      const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.setAttribute('download', `aula-experimental-castelinho-${bookingState.bookingCode}.ics`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    });
  }

  // Inicialização inicial do ticket e travas sequenciais
  syncStepLocks();
  updateTicketSummary();

  // 15. PRÉ-SELEÇÃO DE MODALIDADE SOMENTE VIA QUERY PARAMETER (?modalidade=...)
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const rawModality = (urlParams.get('modalidade') || '').toLowerCase().trim();

    const modalityAliases = {
      'musculacao': 'musculacao',
      'pesos-livres': 'musculacao',
      'forca': 'musculacao',
      'natacao': 'natacao-adulto',
      'natacao-adulto': 'natacao-adulto',
      'natacao-infantil': 'natacao-infantil',
      'infantil': 'natacao-infantil',
      'natacao-bebe': 'natacao-bebe',
      'bebe': 'natacao-bebe',
      'hidroginastica': 'hidroginastica',
      'hidro': 'hidroginastica',
      'coletivas-ritmos': 'coletivas-ritmos',
      'ritmos': 'coletivas-ritmos',
      'funcional': 'coletivas-ritmos'
    };

    const resolvedModality = modalityAliases[rawModality] || (modalitiesData[rawModality] ? rawModality : null);

    if (resolvedModality && modalitiesData[resolvedModality]) {
      const targetCard = document.querySelector(`.modality-select-card[data-modality="${resolvedModality}"]`);
      if (targetCard) {
        modalityCards.forEach((c) => c.classList.remove('selected'));
        targetCard.classList.add('selected');
        const modData = modalitiesData[resolvedModality];
        bookingState.modality = {
          id: resolvedModality,
          name: modData.name,
          icon: modData.icon,
          pack: modData.pack
        };
        syncStepLocks();
        updateTicketSummary();

        // Rolagem suave até a área de agendamento para conveniência do usuário
        setTimeout(() => {
          const bookingSection = document.getElementById('booking-stepper');
          if (bookingSection) {
            bookingSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 280);
      }
    }
  } catch (err) {
    console.warn('Erro ao processar parâmetro de modalidade', err);
  }

  // CONTROLADOR PASSIVO DE TOUCH-HOVER DESLIZANTE (PARIDADE MOBILE SEM CLICAR)
  const initAgendarTouchHover = () => {
    const TOUCH_HOVER_SELECTOR = [
      '.btn',
      '.btn-primary',
      '.btn-secondary',
      '.btn-outline',
      '.btn-glow',
      '.btn-header-whatsapp',
      '.btn-step-prev',
      '.mobile-toggle',
      '.mobile-nav-link',
      '.nav-link',
      '.logo-link',
      '.modality-select-card',
      '.cal-nav-btn:not(:disabled)',
      '.cal-day-cell:not(.disabled)',
      '.quick-date-pill',
      '.shift-tab-btn',
      '.time-slot-card',
      '.trust-badge-item',
      '.how-step-card',
      '.faq-accordion-item',
      '.floating-whatsapp-widget',
      '.footer-links a',
      '.footer-phone a',
      '.phone-link'
    ].join(', ');

    let activeEl = null;
    let decayTimer = null;
    let rafId = null;
    let lastPoint = null;
    let startPoint = null;
    let hasMoved = false;

    const clearDecay = () => {
      if (decayTimer) {
        clearTimeout(decayTimer);
        decayTimer = null;
      }
    };

    const setActiveTarget = (nextEl) => {
      if (activeEl && activeEl !== nextEl) {
        activeEl.classList.remove('is-touch-hover');
      }
      if (nextEl) {
        nextEl.classList.add('is-touch-hover');
        activeEl = nextEl;
      } else {
        activeEl = null;
      }
    };

    const clearAll = () => {
      clearDecay();
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (activeEl) {
        activeEl.classList.remove('is-touch-hover');
        activeEl = null;
      }
    };

    const resolveInteractive = (x, y, fallbackTarget) => {
      let el = null;
      if (typeof document.elementFromPoint === 'function') {
        const hit = document.elementFromPoint(x, y);
        if (hit && hit.closest) {
          el = hit.closest(TOUCH_HOVER_SELECTOR);
        }
      }
      if (!el && fallbackTarget && fallbackTarget.closest) {
        el = fallbackTarget.closest(TOUCH_HOVER_SELECTOR);
      }
      return el;
    };

    document.addEventListener('touchstart', (e) => {
      if (!e.touches || e.touches.length !== 1) return;
      clearDecay();
      const touch = e.touches[0];
      startPoint = { x: touch.clientX, y: touch.clientY };
      lastPoint = startPoint;
      hasMoved = false;
      const target = resolveInteractive(touch.clientX, touch.clientY, e.target);
      setActiveTarget(target);
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
      if (!e.touches || e.touches.length !== 1) return;
      const touch = e.touches[0];
      lastPoint = { x: touch.clientX, y: touch.clientY };
      if (startPoint) {
        const dx = Math.abs(touch.clientX - startPoint.x);
        const dy = Math.abs(touch.clientY - startPoint.y);
        if (dx > 6 || dy > 6) hasMoved = true;
      }
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        if (!lastPoint) return;
        const hit = typeof document.elementFromPoint === 'function'
          ? document.elementFromPoint(lastPoint.x, lastPoint.y)
          : null;
        const target = hit && hit.closest ? hit.closest(TOUCH_HOVER_SELECTOR) : null;
        setActiveTarget(target);
      });
    }, { passive: true });

    document.addEventListener('touchend', () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (!activeEl) return;
      clearDecay();
      if (hasMoved) {
        clearAll();
      } else {
        decayTimer = setTimeout(clearAll, 180);
      }
    }, { passive: true });

    document.addEventListener('touchcancel', clearAll, { passive: true });
    window.addEventListener('blur', clearAll, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearAll();
    });
  };

  initAgendarTouchHover();
});
