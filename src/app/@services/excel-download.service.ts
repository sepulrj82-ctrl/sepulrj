import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Observable } from "rxjs";
import { environment } from "../../environments/environment";
import { SweetAlertService } from "./sweet-alert.service";

@Injectable({
  providedIn: "root",
})
export class ExcelDownloadService {
  constructor(
      private http: HttpClient,
      private sweetAlertService: SweetAlertService,
  ) {}

  downloadFilePDF(
      apiUrl: string,
      command: any,
      filename: string,
  ): Observable<Blob> {
    return this.http.post(environment.apiUrl + apiUrl, command, {
      responseType: "blob",
      headers: new HttpHeaders({
        Accept: "application/pdf",
      }),
    });
  }

  downloadFileEXCEL(
      apiUrl: string,
      command: any,
      filename: string,
  ): Observable<Blob> {
    return this.http.post(environment.apiUrl + apiUrl, command, {
      responseType: "blob",
      headers: new HttpHeaders({
        Accept: "application/json",
      }),
    });
  }

  downloadFileCSV(apiUrl: string, command: any): Observable<Blob> {
    return this.http.post(environment.apiUrl + apiUrl, command, {
      responseType: "blob",
      headers: new HttpHeaders({
        Accept: "*/*",
      }),
    });
  }

  downloadDirectFile(apiUrl: string, params: any): Observable<Blob> {
    return this.http.post(environment.apiUrl + apiUrl, null, {
      params, // 👈 query params (e.g., { accountUuid, year })
      responseType: "blob", // 👈 must be blob for PDF
    });
  }

  triggerDownload(blob: Blob, filename: string): void {
    try {
      // Create a download link
      const a = document.createElement("a");
      const objectUrl = URL.createObjectURL(blob);
      a.href = objectUrl;
      a.download = `_${this.formatDate(new Date())}_` + filename;

      // Trigger download
      a.click();

      // Revoke the object URL to free up memory
      URL.revokeObjectURL(objectUrl);

      // Show success message
      this.sweetAlertService.successMessage("download");
    } catch (error) {
      // If an error occurs, show an error message
      console.error("Download error:", error);
      this.sweetAlertService.errorMessage("download");
    }
  }

  // Function to format the date in 'YYYY-MM-DD_HH-mm-ss' format
  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    const seconds = date.getSeconds().toString().padStart(2, "0");

    return `${year}-${month}-${day}_${hours}-${minutes}-${seconds}`;
  }
}