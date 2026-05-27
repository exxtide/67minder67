/**
 * Minder Authentication
 * Handles login, registration, validation
 */

function checkPasswordStrength(password) {
    var score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^a-zA-Z0-9]/.test(password)) score++;

    if (score <= 2) return 'weak';
    if (score <= 3) return 'medium';
    return 'strong';
}

function updatePasswordStrength(password) {
    var fill = document.getElementById('strength-fill');
    var text = document.getElementById('strength-text');
    if (!fill || !text) return;

    if (!password) {
        fill.className = 'strength-fill';
        fill.style.width = '0';
        text.textContent = '';
        return;
    }

    var strength = checkPasswordStrength(password);
    fill.className = 'strength-fill ' + strength;

    var labels = {
        weak: 'U+0421U+043Bu+0430U+0431U+044BU+0439 U+043FU+0430U+0440U+043EU+043BU+044C',
        medium: 'U+0421U+0440U+0435U+0434U+043DU+0438U+0439 U+043FU+0430U+0440U+043EU+043BU+044C',
        strong: 'U+041DU+0430U+0434U+0451U+0436U+043DU+044BU+0439 U+043FU+0430U+0440U+043EU+043BU+044C'
    };
    text.textContent = labels[strength];
}

// Real-time validation
document.addEventListener('DOMContentLoaded', function() {
    var registerForm = document.getElementById('register-form');
    if (registerForm) {
        var passwordInput = document.getElementById('password');
        if (passwordInput) {
            passwordInput.addEventListener('input', function(e) {
                updatePasswordStrength(e.target.value);
            });
        }

        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            clearErrors();

            var submitBtn = document.getElementById('submit-btn');
            setLoading(submitBtn, true);

            var data = {
                username: document.getElementById('username').value.trim(),
                email: document.getElementById('email').value.trim(),
                password: document.getElementById('password').value,
                password_confirm: document.getElementById('password_confirm').value,
            };

            var hasError = false;

            if (data.username.length < 3) {
                showFieldError('username', 'U+041BU+043E+0433+0438+043D U+0434+043E+043B+0436+0435+043D U+0441+043E+0434+0435+0440+0436+0430+0442+044C U+043C+0438+043D+0438+043C+0443+043C 3 U+0441+0438+043C+0432+043E+043B+0430.');
                hasError = true;
            } else if (!/^[a-zA-Z0-9_]+$/.test(data.username)) {
                showFieldError('username', 'U+0422+043E+043B+044C+043A+043E U+0431+0443+043A+0432+044B, U+0446+0438+0444+0440+044B U+0438 U+043F+043E+0434+0447+0451+0440+043A+0438+0432+0430+043D+0438+0435.');
                hasError = true;
            }

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
                showFieldError('email', 'U+0412+0432+0435+0434+0438+0442+0435 U+043A+043E+0440+0440+0435+043A+0442+043D+044B+0439 email.');
                hasError = true;
            }

            if (data.password.length < 8) {
                showFieldError('password', 'U+041F+0430+0440+043E+043B+044C U+0434+043E+043B+0436+0435+043D U+0441+043E+0434+0435+0440+0436+0430+0442+044C U+043C+0438+043D+0438+043C+0443+043C 8 U+0441+0438+043C+0432+043E+043B+043E+0432.');
                hasError = true;
            } else if (!/[A-Za-z]/.test(data.password)) {
                showFieldError('password', 'U+041F+0430+0440+043E+043B+044C U+0434+043E+043B+0436+0435+043D U+0441+043E+0434+0435+0440+0436+0430+0442+044C U+0445+043E+0442+044F U+0431+044B U+043E+0434+043D+0443 U+0431+0443+043A+0432+0443.');
                hasError = true;
            } else if (!/[0-9]/.test(data.password)) {
                showFieldError('password', 'U+041F+0430+0440+043E+043B+044C U+0434+043E+043B+0436+0435+043D U+0441+043E+0434+0435+0440+0436+0430+0442+044C U+0445+043E+0442+044F U+0431+044B U+043E+0434+043D+0443 U+0446+0438+0444+0440+0443.');
                hasError = true;
            }

            if (data.password !== data.password_confirm) {
                showFieldError('password_confirm', 'U+041F+0430+0440+043E+043B+0438 U+043D+0435 U+0441+043E+0432+043F+0430+0434+0430+044E+0442.');
                hasError = true;
            }

            if (hasError) {
                setLoading(submitBtn, false);
                return;
            }

            try {
                var response = await API.register(data);
                if (response && response.success) {
                    showToast('U+0420+0435+0433+0438+0441+0442+0440+0430+0446+0438+044F U+0443+0441+043F+0435+0448+043D+0430!', 'success');
                    window.location.href = '/database/';
                } else {
                    if (response && response.errors) {
                        Object.keys(response.errors).forEach(function(field) {
                            if (field === '__all__') {
                                showFormError(response.errors[field]);
                            } else {
                                showFieldError(field, response.errors[field]);
                            }
                        });
                    } else {
                        showFormError('U+041E+0448+0438+0431+043A+0430 U+0440+0435+0433+0438+0441+0442+0440+0430+0446+0438+0438. U+041F+043E+043F+0440+043E+0431+0443+0439+0442+0435 U+043F+043E+0437+0436+0435.');
                    }
                    setLoading(submitBtn, false);
                }
            } catch (error) {
                var errorMsg = (error && error.message) ? error.message : 'U+041E+0448+0438+0431+043A+0430 U+0440+0435+0433+0438+0441+0442+0440+0430+0446+0438+0438';
                showFormError(errorMsg);
                showToast(errorMsg, 'error');
                setLoading(submitBtn, false);
            }
        });
    }

    var loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            clearErrors();

            var submitBtn = document.getElementById('submit-btn');
            setLoading(submitBtn, true);

            var data = {
                username: document.getElementById('username').value.trim(),
                password: document.getElementById('password').value,
            };

            if (!data.username) {
                showFieldError('username', 'U+0412+0432+0435+0434+0438+0442+0435 U+043B+043E+0433+0438+043D.');
                setLoading(submitBtn, false);
                return;
            }

            if (!data.password) {
                showFieldError('password', 'U+0412+0432+0435+0434+0438+0442+0435 U+043F+0430+0440+043E+043B+044C.');
                setLoading(submitBtn, false);
                return;
            }

            try {
                var response = await API.login(data);
                if (response && response.success) {
                    showToast('U+0412+0445+043E+0434 U+0432+044B+043F+043E+043B+043D+0435+043D U+0443+0441+043F+0435+0448+043D+043E!', 'success');
                    window.location.href = '/database/';
                } else {
                    if (response && response.errors) {
                        Object.keys(response.errors).forEach(function(field) {
                            if (field === '__all__') {
                                showFormError(response.errors[field]);
                            } else {
                                showFieldError(field, response.errors[field]);
                            }
                        });
                    } else {
                        showFormError('U+041D+0435+0432+0435+0440+043D+044B+0439 U+043B+043E+0433+0438+043D U+0438+043B+0438 U+043F+0430+0440+043E+043B+044C.');
                    }
                    setLoading(submitBtn, false);
                }
            } catch (error) {
                var errorMsg = (error && error.message) ? error.message : 'U+041D+0435+0432+0435+0440+043D+044B+0439 U+043B+043E+0433+0438+043D U+0438+043B+0438 U+043F+0430+0440+043E+043B+044C.';
                showFormError(errorMsg);
                showToast(errorMsg, 'error');
                setLoading(submitBtn, false);
            }
        });
    }
});

function showFieldError(fieldName, message) {
    var errorEl = document.getElementById(fieldName + '-error');
    var inputEl = document.getElementById(fieldName);
    if (errorEl) errorEl.textContent = message;
    if (inputEl) inputEl.classList.add('error');
}

function showFormError(message) {
    var errorEl = document.getElementById('form-error');
    if (errorEl) errorEl.textContent = message;
}

function clearErrors() {
    document.querySelectorAll('.form-error').forEach(function(el) { el.textContent = ''; });
    document.querySelectorAll('.form-input').forEach(function(el) { el.classList.remove('error'); });
}
