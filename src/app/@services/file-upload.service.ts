import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { HttpClient } from "@angular/common/http";

@Injectable({
  providedIn: "root",
})
export class FileUploadService {
  private baseUrl = "http://localhost:8080/api/upload";

  constructor(private http: HttpClient) {}

  uploadImage(file: File): Observable<any> {
    const formData = new FormData();
    formData.append("file", file);

    return this.http.post(this.baseUrl, formData);
  }
}
