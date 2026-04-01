export const ErrorCodeConstants = {
    'U001' : 'Token tidak sah.',

    getErrorMessage(errorCode: string) {
        let elm = this[errorCode];
        if (!elm) {
            elm = 'Ralat tidak diketahui.';
        }
        return elm;
    },
}
