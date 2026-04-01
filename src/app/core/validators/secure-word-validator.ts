import {TranslateService} from "@ngx-translate/core";

export function validateSecureWord(tl: TranslateService, secureWord: string): string[] {
    const errors: string[] = [];
    let translation: any;

    tl.stream('init.token').subscribe((res: string) => {
        translation = tl.instant([
            'error.auth.secureWord.minimumChar',
            'error.auth.secureWord.minimumUpperChar',
            'error.auth.secureWord.minimumSmallChar',
            'error.auth.secureWord.minimumDigits',
            'error.auth.secureWord.noSpecialChar',
        ]);
    });

    if (secureWord.length < 8) {
        errors.push(translation['error.auth.secureWord.minimumChar']);
    }
    if (!/[a-z]/.test(secureWord)) {
        errors.push(translation['error.auth.secureWord.minimumSmallChar']);
    }
    if (!/[A-Z]/.test(secureWord)) {
        errors.push(translation['error.auth.secureWord.minimumUpperChar']);
    }
    if (!/[0-9]/.test(secureWord)) {
        errors.push(translation['error.auth.secureWord.minimumDigits']);
    }
    if (/[\W_]/.test(secureWord)) {
        // Ensures no special characters
        errors.push(translation['error.auth.secureWord.noSpecialChar']);
    }

    return errors;
}
