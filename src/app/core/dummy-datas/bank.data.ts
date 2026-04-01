export interface Bank {
    id: number;
    name: string;
}
export class BankData {
    public static bank: Bank[] = [
        { id: 10, name: 'Affin Bank' },
        { id: 17, name: 'Agrobank' },
        { id: 16, name: 'Alliance Bank' },
        { id: 18, name: 'Al-Rajhi Bank' },
        { id: 5, name: 'AmBank' },
        { id: 7, name: 'Bank Rakyat' },
        { id: 14, name: 'Bank Simpanan Nasional (BSN)' },
        { id: 15, name: 'Bank Muamalat Malaysia' },
        { id: 11, name: 'Bank Islam Malaysia' },
        { id: 1, name: 'CIMB Bank' },
        { id: 13, name: 'CitiBank Malaysia' },
        { id: 20, name: 'Co-op Bank Pertama' },
        { id: 4, name: 'Hong Leong Bank' },
        { id: 9, name: 'HSBC Bank Malaysia' },
        { id: 19, name: 'MBSB Bank Berhad' },
        { id: 19, name: 'Malayan Bank Berhad' }, // Duplicate value
        { id: 21, name: 'OCBC Bank Malaysia' },
        { id: 2, name: 'Public Bank Berhad' },
        { id: 3, name: 'RHB Bank' },
        { id: 12, name: 'Standard Chartered Bank Malaysia' },
        { id: 6, name: 'UOB Malaysia Bank' },
    ];
}
