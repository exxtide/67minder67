from django import forms
from django.contrib.auth.models import User
from django.core.validators import validate_email
import re


class RegisterForm(forms.Form):
    username = forms.CharField(
        max_length=150,
        widget=forms.TextInput(attrs={
            'placeholder': 'U+041FU+0440U+0438U+0434U+0443U+043CU+0430U+0439U+0442U+0435 U+043BU+043EU+0433U+0438U+043D',
            'autocomplete': 'username'
        })
    )
    email = forms.EmailField(
        widget=forms.EmailInput(attrs={
            'placeholder': 'your@email.com',
            'autocomplete': 'email'
        })
    )
    password = forms.CharField(
        widget=forms.PasswordInput(attrs={
            'placeholder': 'U+041CU+0438U+043DU+0438U+043CU+0443U+043C 8 U+0441U+0438U+043CU+0432U+043EU+043BU+043EU+0432',
            'autocomplete': 'new-password'
        })
    )
    password_confirm = forms.CharField(
        widget=forms.PasswordInput(attrs={
            'placeholder': 'U+041FU+043EU+0432U+0442U+043EU+0440U+0438U+0442U+0435 U+043FU+0430U+0440U+043EU+043BU+044C',
            'autocomplete': 'new-password'
        })
    )

    def clean_username(self):
        username = self.cleaned_data['username'].strip()
        if len(username) < 3:
            raise forms.ValidationError('U+041BU+043EU+0433U+0438U+043D U+0434U+043EU+043BU+0436U+0435U+043D U+0441U+043EU+0434U+0435U+0440U+0436U+0430U+0442U+044C U+043CU+0438U+043DU+0438U+043CU+0443U+043C 3 U+0441U+0438U+043CU+0432U+043EU+043Bu+0430.')
        if not re.match(r'^[a-zA-Z0-9_]+$', username):
            raise forms.ValidationError('U+041BU+043E+0433U+0438U+043D U+043CU+043E+0436U+0435U+0442 U+0441U+043E+0434U+0435U+0440U+0436U+0430U+0442U+044C U+0442U+043EU+043BU+044CU+043A+043E U+0431U+0443U+043AU+0432U+044B, U+0446U+0438U+0444U+0440U+044B U+0438 U+043F+043E+0434+0447+0451+0440+043A+0438+0432+0430+043D+0438+0435.')
        if User.objects.filter(username=username).exists():
            raise forms.ValidationError('U+042D+0442+043E+0442 U+043B+043E+0433+0438+043D U+0443+0436+0435 U+0437+0430+043D+044F+0442.')
        return username

    def clean_email(self):
        email = self.cleaned_data['email'].strip().lower()
        validate_email(email)
        if User.objects.filter(email=email).exists():
            raise forms.ValidationError('U+042D+0442+0430 U+043F+043E+0447+0442+0430 U+0443+0436+0435 U+0438+0441+043F+043E+043B+044C+0437+0443+0435+0442+0441+044F.')
        return email

    def clean_password(self):
        password = self.cleaned_data['password']
        if len(password) < 8:
            raise forms.ValidationError('U+041F+0430+0440+043E+043B+044C U+0434+043E+043B+0436+0435+043D U+0441+043E+0434+0435+0440+0436+0430+0442+044C U+043C+0438+043D+0438+043C+0443+043C 8 U+0441+0438+043C+0432+043E+043B+043E+0432.')
        if not re.search(r'[A-Za-z]', password):
            raise forms.ValidationError('U+041F+0430+0440+043E+043B+044C U+0434+043E+043B+0436+0435+043D U+0441+043E+0434+0435+0440+0436+0430+0442+044C U+0445+043E+0442+044F U+0431+044B U+043E+0434+043D+0443 U+0431+0443+043A+0432+0443.')
        if not re.search(r'[0-9]', password):
            raise forms.ValidationError('U+041F+0430+0440+043E+043B+044C U+0434+043E+043B+0436+0435+043D U+0441+043E+0434+0435+0440+0436+0430+0442+044C U+0445+043E+0442+044F U+0431+044B U+043E+0434+043D+0443 U+0446+0438+0444+0440+0443.')
        return password

    def clean(self):
        cleaned_data = super().clean()
        password = cleaned_data.get('password')
        password_confirm = cleaned_data.get('password_confirm')
        if password and password_confirm and password != password_confirm:
            raise forms.ValidationError('U+041F+0430+0440+043E+043B+0438 U+043D+0435 U+0441+043E+0432+043F+0430+0434+0430+044E+0442.')
        return cleaned_data


class LoginForm(forms.Form):
    username = forms.CharField(
        max_length=150,
        widget=forms.TextInput(attrs={
            'placeholder': 'U+0412+0432+0435+0434+0438+0442+0435 U+043B+043E+0433+0438+043D',
            'autocomplete': 'username'
        })
    )
    password = forms.CharField(
        widget=forms.PasswordInput(attrs={
            'placeholder': 'U+0412+0432+0435+0434+0438+0442+0435 U+043F+0430+0440+043E+043B+044C',
            'autocomplete': 'current-password'
        })
    )

    def clean(self):
        cleaned_data = super().clean()
        return cleaned_data
