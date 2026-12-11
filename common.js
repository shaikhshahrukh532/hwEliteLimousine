// H&W ELITE LIMOUSINE shared JavaScript

const dateInput = document.getElementById('date');
const timeInput = document.getElementById('time');
const enquiryForm = document.getElementById('enquiryForm');
const nameInput = document.getElementById('name');
const phoneInput = document.getElementById('phone');
const paxInput = document.getElementById('pax');
const serviceInput = document.getElementById('service');
const notesInput = document.getElementById('notes');
const languageSelect = document.getElementById('languageSelect');
const originalDocumentTitle = document.title;

let translations = {};
let titleTranslations = {};
let validationMessages = {};
let currentLanguage = 'en';

let datePicker = null;
let timePicker = null;

async function loadLanguageFiles() {
    try {
        const [textResponse, validationResponse] = await Promise.all([
            fetch('languages/text.json'),
            fetch('languages/validation.json')
        ]);

        if (!textResponse.ok || !validationResponse.ok) {
            throw new Error('Could not load language JSON files.');
        }

        const textData = await textResponse.json();

        validationMessages = await validationResponse.json();
        translations = textData.translations || {};
        titleTranslations = textData.titleTranslations || {};

        let savedLanguage = 'en';

        try {
            const stored = localStorage.getItem('hw-limousine-language');

            if (stored && translations[stored]) {
                savedLanguage = stored;
            }
        } catch (error) {
            // Local storage may be disabled.
        }

        applyLanguage(savedLanguage);

    } catch (error) {
        console.error('Language file loading failed:', error);
    }
}

function localDateString(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');

    return `${y}-${m}-${d}`;
}

function updateDateTimeLimits() {
    if (!dateInput || !timeInput) return;

    const now = new Date();
    const today = localDateString(now);

    if (datePicker) {
        datePicker.set('minDate', today);
    }

    if (dateInput.value === today) {
        const nextMinute = new Date(now.getTime() + 60000);

        const minTime =
            `${String(nextMinute.getHours()).padStart(2, '0')}:` +
            `${String(nextMinute.getMinutes()).padStart(2, '0')}`;

        if (timePicker) {
            timePicker.set('minTime', minTime);
        }

        if (timeInput.value && timeInput.value < minTime) {
            timeInput.value = '';

            if (timePicker) {
                timePicker.clear();
            }
        }

    } else {
        if (timePicker) {
            timePicker.set('minTime', '00:00');
        }
    }
}

function applyLanguage(language) {

    const dictionary = translations[language] || translations.en;

    if (!dictionary) return;

    currentLanguage = translations[language] ? language : 'en';

    const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT
    );

    let node;

    while ((node = walker.nextNode())) {

        if (node.__englishOriginal === undefined) {
            node.__englishOriginal = node.nodeValue;
        }

        const original = node.__englishOriginal;
        const trimmed = original.trim();

        if (!trimmed) continue;

        const translated = dictionary[trimmed] || trimmed;

        const leading = original.match(/^\s*/)[0];
        const trailing = original.match(/\s*$/)[0];

        node.nodeValue = leading + translated + trailing;
    }

    document.querySelectorAll('[placeholder], [aria-label]').forEach(element => {

        if (element.hasAttribute('placeholder')) {

            if (element.dataset.englishPlaceholder === undefined) {
                element.dataset.englishPlaceholder =
                    element.getAttribute('placeholder');
            }

            const original = element.dataset.englishPlaceholder;

            element.setAttribute(
                'placeholder',
                dictionary[original] || original
            );
        }

        if (element.hasAttribute('aria-label')) {

            if (element.dataset.englishAriaLabel === undefined) {
                element.dataset.englishAriaLabel =
                    element.getAttribute('aria-label');
            }

            const original = element.dataset.englishAriaLabel;

            element.setAttribute(
                'aria-label',
                dictionary[original] || original
            );
        }
    });

    document.documentElement.lang = currentLanguage;

    document.title =
        titleTranslations[currentLanguage]?.TITLE ||
        originalDocumentTitle;

    if (languageSelect) {
        languageSelect.value = currentLanguage;
    }

    try {
        localStorage.setItem(
            'hw-limousine-language',
            currentLanguage
        );
    } catch (error) {
        // Local storage may be disabled.
    }

    if (phoneInput) validatePhone();
    if (paxInput) validatePax();
}

function validatePhone() {

    if (!phoneInput) return true;

    const phone = phoneInput.value.trim();

    const valid =
        !phone ||
        (
            /^[+]?[(]?[0-9][0-9 ()-]{5,18}[0-9)]$/.test(phone) &&
            phone.replace(/\D/g, '').length >= 7 &&
            phone.replace(/\D/g, '').length <= 15
        );

    const messages = validationMessages.validatePhone || {};

    phoneInput.setCustomValidity(
        valid
            ? ''
            : (
                messages[currentLanguage] ||
                messages.en ||
                'Enter a valid phone number.'
            )
    );

    return valid;
}

function validatePax() {

    if (!paxInput) return true;

    const pax = paxInput.value.trim();

    const valid =
        !pax ||
        (
            /^\d+$/.test(pax) &&
            Number(pax) >= 1 &&
            Number(pax) <= 1000
        );

    const messages = validationMessages.validatePax || {};

    paxInput.setCustomValidity(
        valid
            ? ''
            : (
                messages[currentLanguage] ||
                messages.en ||
                'Enter a valid passenger count.'
            )
    );

    return valid;
}

function sendWA(e) {

    e.preventDefault();

    updateDateTimeLimits();

    const t =
        validationMessages.sendWA?.[currentLanguage] ||
        validationMessages.sendWA?.en;

    if (!t) {
        console.error('WhatsApp validation messages are unavailable.');
        return;
    }

    nameInput.value = nameInput.value.trim();

    nameInput.setCustomValidity(
        nameInput.value ? '' : t.name
    );

    dateInput.setCustomValidity(
        dateInput.value ? '' : t.dateRequired
    );

    timeInput.setCustomValidity(
        timeInput.value ? '' : t.timeRequired
    );

    serviceInput.setCustomValidity(
        serviceInput.value ? '' : t.serviceRequired
    );

    if (!nameInput.reportValidity()) return;
    if (!dateInput.reportValidity()) return;
    if (!timeInput.reportValidity()) return;
    if (!serviceInput.reportValidity()) return;

    if (!validatePhone() || !validatePax()) {
        enquiryForm.reportValidity();
        return;
    }

    if (!enquiryForm.reportValidity()) return;

    const now = new Date();

    const [year, month, day] =
        dateInput.value.split('-').map(Number);

    const [hours, minutes] =
        timeInput.value.split(':').map(Number);

    const selected = new Date(
        year,
        month - 1,
        day,
        hours,
        minutes
    );

    if (selected <= now) {

        timeInput.setCustomValidity(t.future);
        timeInput.reportValidity();
        timeInput.setCustomValidity('');

        return;
    }

    const selectedService =
        serviceInput.options[
            serviceInput.selectedIndex
        ].text.trim();

    const message =
        `${t.greeting}\n\n` +
        `${t.nameLabel}: ${nameInput.value}\n` +
        `${t.dateLabel}: ${dateInput.value}\n` +
        `${t.timeLabel}: ${timeInput.value}\n` +
        `${t.phoneLabel}: ${phoneInput.value.trim() || t.missing}\n` +
        `${t.paxLabel}: ${paxInput.value || t.missing}\n` +
        `${t.serviceLabel}: ${selectedService}\n` +
        `${t.notesLabel}: ${notesInput.value.trim() || t.none}`;

    const whatsappUrl =
        'https://wa.me/6580162609?text=' +
        encodeURIComponent(message);

    window.open(
        whatsappUrl,
        '_blank',
        'noopener,noreferrer'
    );
}

function initializeDateTimePickers() {
    if (!dateInput || !timeInput || typeof flatpickr === 'undefined') {
        console.error('Flatpickr could not be loaded.');
        return;
    }

    // Date picker
    datePicker = flatpickr(dateInput, {
        dateFormat: 'Y-m-d',
        minDate: 'today',
        allowInput: false,
        disableMobile: true,

        onChange: function () {
            updateDateTimeLimits();

            if (timePicker) {
                timePicker.clear();
            }
        }
    });

    // Time picker
    timePicker = flatpickr(timeInput, {
        enableTime: true,
        noCalendar: true,
        dateFormat: 'H:i',
        time_24hr: true,
        minuteIncrement: 5,
        allowInput: false,
        disableMobile: true
    });

    updateDateTimeLimits();
}

// Language selector
if (languageSelect) {
    languageSelect.addEventListener(
        'change',
        () => applyLanguage(languageSelect.value)
    );
}

// Date and time events
if (dateInput) {
    dateInput.addEventListener('change', updateDateTimeLimits);
    dateInput.addEventListener('focus', updateDateTimeLimits);
}

if (timeInput) {
    timeInput.addEventListener('focus', updateDateTimeLimits);
    timeInput.addEventListener('click', updateDateTimeLimits);
}

// Validation events
if (phoneInput) {
    phoneInput.addEventListener('input', validatePhone);
}

if (paxInput) {
    paxInput.addEventListener('input', validatePax);
}

// Initialize
initializeDateTimePickers();
loadLanguageFiles();