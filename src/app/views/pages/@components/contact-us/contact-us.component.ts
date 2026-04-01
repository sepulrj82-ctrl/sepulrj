import {Component, OnInit} from "@angular/core";
import {NgbDropdownModule} from "@ng-bootstrap/ng-bootstrap";
import {Router} from "@angular/router";
import {
    ContactTimeslotDto,
    ContactUsControllerService,
    ContactUsDto,
    InquiryDto,
    UserControllerService,
    UserDto,
} from "@services/gen";
import {DomSanitizer, SafeHtml, SafeResourceUrl,} from "@angular/platform-browser";
import {TranslatePipe, TranslateService} from "@ngx-translate/core";
import {LangService} from "@services/lang.service";
import {AuthService} from "@services/auth-service";
import {NgFor, NgIf} from "@angular/common";
import {SpinnerComponent} from "../../@shared/spinner/spinner.component";
import {FaqComponent} from "../faq/faq.component";
import {FormsModule} from "@angular/forms";
import {CardComponent} from "@views/pages/@shared/card/card/card.component";
import {BtnProcessComponent} from "@views/pages/@shared/btn-process/btn-process.component";
import {HttpClient} from "@angular/common/http";

@Component({
  selector: "app-contact-us",
  standalone: true,
  imports: [
    NgbDropdownModule,
    TranslatePipe,
    NgIf,
    NgFor,
    SpinnerComponent,
    FaqComponent,
    FormsModule,
    CardComponent,
    BtnProcessComponent,
  ],
  styleUrl: "./contact-us.component.scss",
  templateUrl: "./contact-us.component.html",
})

export class ContactUsComponent implements OnInit {
  contactUs: ContactUsDto = {};
  mapUrl: SafeResourceUrl;
  userDto: UserDto;
  mapImageUrl = 'images/cu_bg.png'; // or dynamic image from backend

  constructor(
    private router: Router,
    private tl: TranslateService,
    protected langService: LangService,
    private cus: ContactUsControllerService,
    private sanitizer: DomSanitizer,
    private authService: AuthService,
    private userControllerService: UserControllerService,
    private httpClient: HttpClient,
  ) {}

  ngOnInit(): void {
    this.userDto = this.authService.getUser();
    this.getUserProfile();
    this.getContactInfo();
  }

  getContactInfo() {
    this.cus.getContactUsGet().subscribe((res) => {
      this.contactUs = res;
      this.contactUs.contactLocations = this.contactUs.contactLocations.map(loc => ({
        ...loc,
        htmlAddress: this.sanitizer.bypassSecurityTrustHtml(loc.address),
        htmlAddressEn: this.sanitizer.bypassSecurityTrustHtml(loc.addressEn),
        mapUrl: this.sanitizer.bypassSecurityTrustResourceUrl(
            this.convertToEmbedUrl(loc.map)
        )
      }));
        this.contactUs.contactLocations.forEach(loc => {
            this.loadTimeslots(loc);
        });
    });

  }

  loadTimeslots(location: any){
      this.cus.getListAvailableContactTimeslotGet(location.id)
          .subscribe(
              (res) => {
                  location.timeslots = res || [];

                  const counterSlots = location.timeslots.filter(t => t.timeslotType === 'COUNTER');
                  const hotlineSlots = location.timeslots.filter(t => t.timeslotType === 'HOTLINE');

                  location.htmlCounterHr = this.sanitizer.bypassSecurityTrustHtml(
                      this.formatOperationHours(counterSlots, 'ms')
                  );
                  location.htmlCounterHrEn = this.sanitizer.bypassSecurityTrustHtml(
                      this.formatOperationHours(counterSlots, 'en')
                  );

                  location.htmlCallCentreHotlineHr = this.sanitizer.bypassSecurityTrustHtml(
                      this.formatOperationHours(hotlineSlots, 'ms')
                  );
                  location.htmlCallCentreHotlineHrEn = this.sanitizer.bypassSecurityTrustHtml(
                      this.formatOperationHours(hotlineSlots, 'en')
                  );
              },
              (error) => {
                  console.error('Error loading timeslots:', error);
                  // Fallback to old text fields if timeslots fail
                  location.htmlCounterHr = this.sanitizer.bypassSecurityTrustHtml(
                      location.counterOperationTime || 'Tiada maklumat'
                  );
                  location.htmlCounterHrEn = this.sanitizer.bypassSecurityTrustHtml(
                      location.counterOperationTimeEn || 'No information'
                  );
                  location.htmlCallCentreHotlineHr = this.sanitizer.bypassSecurityTrustHtml(
                      location.ltatHotlineOperationTime || 'Tiada maklumat'
                  );
                  location.htmlCallCentreHotlineHrEn = this.sanitizer.bypassSecurityTrustHtml(
                      location.ltatHotlineOperationTimeEn || 'No information'
                  );
              }
          );
  }
  formatOperationHours(timeslots: ContactTimeslotDto[], language: 'ms' | 'en'): string {
      if(!timeslots || timeslots.length === 0){
          return language === 'ms' ? 'Tiada maklumat' : 'No information';
      }

      const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
      const dayLabels = {
          'ms': ['Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu', 'Ahad'],
          'en': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
      };

      const dayGroups: {days: string[], times: string[] }[] = [];

      days.forEach((day, index) => {
          const daySlots = timeslots.filter(t => t.dayOfWeek === day && t.active);

          if (daySlots.length > 0) {
              const sortedSlots = daySlots.sort((a, b) => {
                  const timeA = this.parseTimeToMinutes(a.startTime as any);
                  const timeB = this.parseTimeToMinutes(b.startTime as any);
                  return timeA - timeB;
              });

              const times = sortedSlots.map(s =>
                  `${this.formatTime(s.startTime as any)} - ${this.formatTime(s.endTime as any)}`
              );
              const timesStr = times.join(', ');

              const lastGroup = dayGroups[dayGroups.length - 1];
              const canGroup = lastGroup &&
                  lastGroup.times.join(', ') === timesStr &&
                  days.indexOf(lastGroup.days[lastGroup.days.length - 1]) === index - 1;

              if (canGroup) {
                  // Add to existing group (consecutive day with same times)
                  lastGroup.days.push(day);
              } else {
                  // Create new group
                  dayGroups.push({ days: [day], times: times });
              }
          }
      });

      let html = '<div class="operation-hours" style="font-size: 0.95rem;">';

      dayGroups.forEach(group => {
          const firstDayIndex = days.indexOf(group.days[0]);
          const lastDayIndex = days.indexOf(group.days[group.days.length - 1]);

          let dayLabel;
          if (group.days.length === 1) {
              dayLabel = dayLabels[language][firstDayIndex];
          } else {
              const firstDay = dayLabels[language][firstDayIndex];
              const lastDay = dayLabels[language][lastDayIndex];
              dayLabel = `${firstDay} - ${lastDay}`;
          }

          if (group.times.length === 1) {
              html += `
                <div class="mb-2" style="display: flex; gap: 8px;">
                    <strong style="min-width: 140px; flex-shrink: 0;">${dayLabel}:</strong>
                    <span>${group.times[0]}</span>
                </div>`;
          } else {
              html += `<div class="mb-2">`;
              html += `
                <div style="display: flex; gap: 8px; margin-bottom: 4px;">
                    <strong style="min-width: 140px; flex-shrink: 0;">${dayLabel}:</strong>
                    <span>${group.times[0]}</span>
                </div>`;

              for (let i = 1; i < group.times.length; i++) {
                  html += `
                    <div style="display: flex; gap: 8px; margin-bottom: 4px;">
                        <span style="min-width: 140px; flex-shrink: 0;"></span>
                        <span>${group.times[i]}</span>
                    </div>`;
              }
              html += `</div>`;
          }
      });
      html += '</div>';
      return html;
  }

    parseTimeToMinutes(time: string): number {
        if (!time) return 0;

        const parts = time.split(':');
        const hours = parseInt(parts[0]);
        const minutes = parseInt(parts[1]);

        return (hours * 60) + minutes;
    }

  // Format time from "09:00:00" to "09:00 AM"
  formatTime(time:string): string {
      if (!time) return '';

      const parts = time.split(':');
      const hourNum = parseInt(parts[0]);
      const minute = parts[1];

      if (hourNum === 0) return `12:${minute} AM`;
      if (hourNum < 12) return `${parts[0]}:${minute} AM`;
      if (hourNum === 12) return `${parts[0]}:${minute} PM`;
      return `${(hourNum - 12).toString().padStart(2, '0')}:${minute} PM`;
  }

  getEmailLink(): string {
    return this.contactUs.emailLink;
  }

  navToMap(location: any) {
    return 'https://www.google.com/maps/search/' + encodeURIComponent(
        this.langService.currentLocale === 'Malay'
            ? location.address
            : location.addressEn
    );
  }


  transformHtml(content: string): string {
    if (!content) return content;

    const plainText = content
      .replace(/<div>/gi, "") // Remove opening <div>
      .replace(/<\/div>/gi, "\n") // Replace closing </div> with newline
      .replace(/<p[^>]*>/gi, "") // Remove opening <p> with any attributes
      .replace(/<\/p>/gi, "\n") // Replace closing </p> with newline
      .replace(/<br\s*\/?>/gi, "\n") // Replace <br> or <br/> with newline
      .replace(/<span[^>]*>/gi, "") // Remove opening <span> with any attributes
      .replace(/<\/span>/gi, "") // Remove closing </span>
      .replace(/&nbsp;/gi, " ") // Replace &nbsp; with space
      .replace(/&amp;/gi, "&"); // Optional: decode &amp; if needed

    return plainText.trim();
  }

  openComplaint(event) {
    event.preventDefault();
    this.router.navigateByUrl(
      "/inquiry/compose?type=" + InquiryDto.TypeEnum.Inquiry,
    );
  }

  getUserProfile() {
    this.userControllerService.getUserByUuidGet(this.userDto.uuid).subscribe(
      (res) => {
        this.userDto = res;
      },
      (error) => {
        console.log(error);
      },
    );
  }

  getMessage(whatsappLink) {
    return whatsappLink
      ? whatsappLink
          .replace("[MILITARY_NO]", this.userDto?.userProfile?.militaryNo)
          .replace("[FULLNAME]", this.userDto?.userProfile?.fullName)
          .replace("[PHONE_NO]", this.userDto?.userProfile?.phone)
      : whatsappLink;
  }

  generateWhatsappLink() {
    const phoneNo = this.contactUs.whatsapp;
    const cleanMsg = this.getMessage(
      this.transformHtml(this.contactUs.whatsappMessage),
    );
    const body = encodeURIComponent(cleanMsg);
    this.contactUs.whatsappLink = `https://api.whatsapp.com/send?phone=6${phoneNo}&text=${body}`;

    return this.contactUs.whatsappLink;
  }

  generateEmailLink() {
    const cleanMsg = this.getMessage(
      this.transformHtml(this.contactUs.emailMessage),
    );
    const body = encodeURIComponent(cleanMsg);
    this.contactUs.emailLink = `mailto:${this.contactUs.email}?&body=${body}`;

    return this.contactUs.emailLink;
  }

  convertToEmbedUrl(url: string): string {
    if (url.includes("/embed")) {
      return url;
    }

    let address = "";
    if (url.includes("/place/")) {
      address = url.split("/place/")[1].split("/")[0];
    }
    if (url.includes("/search/")) {
      address = url.split("/search/")[1];
    }
    if (!address) {
      address = encodeURIComponent(url);
    }
    return `https://www.google.com/maps?q=${address}&output=embed`;
  }


}
