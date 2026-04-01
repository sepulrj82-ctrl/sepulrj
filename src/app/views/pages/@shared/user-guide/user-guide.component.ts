import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { TranslatePipe } from "@ngx-translate/core";
import { CommonModule } from '@angular/common'

import Swal from "sweetalert2";
import { LocalStorageService } from "../../../../@services/local-storage.service";
import {
  LangService,
  LanguageData,
  LanguageType,
} from "../../../../@services/lang.service";

@Component({
  selector: 'app-user-guide',
  standalone: true,
  imports: [TranslatePipe,
    CommonModule
  ],
  templateUrl: './user-guide.component.html',
  styleUrl: './user-guide.component.scss'
})
export class UserGuideComponent implements OnInit {
  drawerOpen = false;
  expandedSection: string | null = null;
  docsBySection: any[] = [];

  constructor(private http: HttpClient,
    private ls: LocalStorageService,
    protected langService: LangService,
  ) {}

  ngOnInit(): void {
    this.http.get<any[]>('./data/user-manual.json').subscribe(data => {
      this.docsBySection = data;
      
      if (this.docsBySection.length > 0) {
        this.expandedSection = this.docsBySection[0].section;
      }
    });
  }

  toggleSection(title: string): void {
    this.expandedSection = this.expandedSection === title ? null : title;
  }

  toggleDrawer(): void {
    this.drawerOpen = !this.drawerOpen;
  }

  downloadPdf(fileObj: { [key: string]: string }): void {
    const lang = this.ls.getItem("lang") || 'en';
    const file = fileObj[lang] || fileObj['en'];
    const path = './pdfs/'+ file;

    this.http.head(path, { observe: 'response' }).subscribe({
      next: () => {
        window.open(path, '_blank');
      },
      error: (err) => {
        Swal.fire(
          this.langService.get("userGuide.error.title"),
          this.langService.get("userGuide.error.nofound"),
          "error"
        );
      }
    });
    
  }
}
