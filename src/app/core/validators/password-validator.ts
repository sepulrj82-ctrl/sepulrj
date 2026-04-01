import {TranslateService} from "@ngx-translate/core";

export function validatePassword(tl: TranslateService, password: string): string[] {
    const errors: string[] = [];
    let translation: any;

    tl.stream('init.token').subscribe((res: string) => {
        translation = tl.instant([
            'error.auth.password.minimumChar',
            'error.auth.password.minimumUpperChar',
            'error.auth.password.minimumSmallChar',
            'error.auth.password.minimumDigits',
            'error.auth.password.minimumSpecialChar',
            'error.auth.password.easyPatternChar',
        ]);
    });

    if (password.length < 8) {
        errors.push(translation['error.auth.password.minimumChar']);
    }
    if (!/[A-Z]/.test(password)) {
        errors.push(translation['error.auth.password.minimumUpperChar']);
    }
    if (!/[a-z]/.test(password)) {
        errors.push(translation['error.auth.password.minimumSmallChar']);
    }
    if (!/[0-9]/.test(password)) {
        errors.push(translation['error.auth.password.minimumDigits']);
    }
    if (!/[\W_]/.test(password)) {
        errors.push(translation['error.auth.password.minimumSpecialChar']);
    }
    if (/password|123456|qwerty/i.test(password)) {
        errors.push(translation['error.auth.password.easyPatternChar']);
    }

    return errors;
}
