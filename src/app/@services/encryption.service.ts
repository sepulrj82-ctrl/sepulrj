import * as CryptoJS from "crypto-js";
import {Injectable} from "@angular/core";

@Injectable({
    providedIn: 'root'
})
export class EncryptionService {

    private secretKey = '1pFXNzbvnRuQsr0k7UmS+WiurixTbJ8wlbd992IJ594=';

    decrypt(stringToDecrypt: unknown): string {
        const decodedKey = CryptoJS.enc.Base64.parse(this.secretKey);
        const decryptedData = CryptoJS.AES.decrypt(stringToDecrypt, decodedKey, {
            mode: CryptoJS.mode.ECB,
            padding: CryptoJS.pad.Pkcs7
        });

        return decryptedData.toString(CryptoJS.enc.Utf8);
    }

    async encryptGcm(plainText: string): Promise<string> {
        const keyBytes = Uint8Array.from(atob(this.secretKey), c => c.charCodeAt(0));
        const key = await crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false, ['encrypt']);

        const iv = crypto.getRandomValues(new Uint8Array(12));
        const encodedText = new TextEncoder().encode(plainText);

        const cipherText = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encodedText);

        const combined = new Uint8Array(iv.length + cipherText.byteLength);
        combined.set(iv);
        combined.set(new Uint8Array(cipherText), iv.length);

        // url safe base64 encoding
        return btoa(String.fromCharCode(...combined))
            .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
}
