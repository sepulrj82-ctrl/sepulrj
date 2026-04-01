import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe, NgClass } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';

// Import your generated service and DTO
import {
    AnnouncementControllerService,
    AnnouncementDto
} from '../../../../../../@services/gen';

// Import all required shared components
import { CardComponent } from '../../../../@shared/card/card/card.component';
import { CardContentComponent } from '../../../../@shared/card/card-content/card-content.component';
import { CardHeaderComponent } from '../../../../@shared/card/card-header/card-header.component';
import { CardFooterComponent } from '../../../../@shared/card/card-footer/card-footer.component';
import { SpinnerComponent } from '../../../../@shared/spinner/spinner.component';
import { BtnProcessComponent } from '../../../../@shared/btn-process/btn-process.component';

import { LangService } from '../../../../../../@services/lang.service';


@Component({
    selector: 'app-announcement-detail',
    standalone: true,
    imports: [
        CommonModule,
        TranslatePipe,
        CardComponent,
        CardContentComponent,
        CardHeaderComponent,
        CardFooterComponent,
        SpinnerComponent,
        DatePipe,
        NgClass,
        NgbTooltip,
        BtnProcessComponent
    ],
    templateUrl: './announcement-detail.component.html',
    styleUrls: ['./announcement-detail.component.scss'],
})
export class AnnouncementDetailComponent implements OnInit {

    // 💥 FIX 1: DECLARE ALL MISSING PROPERTIES 💥
    announcementId: string | null = null; // Changed to string (UUID)
    announcementData: AnnouncementDto | null = null; // Used in *ngIf
    isLoading: boolean = true; // Used to show/hide spinner
    fallbackImage = 'assets/images/logo/MyWIRA.png'; // Used in template for image error

    constructor(
        // 💥 FIX 2: INJECT ALL SERVICES USED IN THE CLASS 💥
        private route: ActivatedRoute, // Used in ngOnInit
        private router: Router, // Used in goBack/goToEdit
        private as: AnnouncementControllerService, // Used in fetchAnnouncementDetail (for API calls)
        public langService: LangService // Used in template
    ) {}

    ngOnInit() {
        this.route.queryParams.subscribe(params => {
            const id = params['id'];
            if (id) {
                this.announcementId = id; // Keep as string (UUID)
                this.fetchAnnouncementDetail(this.announcementId);
            } else {
                this.router.navigate(['/admin/announcement/list']);
            }
        });
    }

    fetchAnnouncementDetail(id: string) {
        this.isLoading = true;

        // This now correctly passes the UUID string to the service
        this.as.getAnnouncementByIdGet(id).subscribe({
            next: (data) => {
                this.announcementData = data;
                this.isLoading = false;
            },
            error: (error) => {
                console.error('Error fetching announcement detail:', error);
                this.isLoading = false;
                // Handle API error case
            }
        });
    }

    handleImgError(event: Event): void {
        const target = event.target as HTMLImageElement;
        // Prevents infinite loop if fallback image itself fails
        if (target.src.indexOf(this.fallbackImage) === -1) {
            target.src = this.fallbackImage;
        }
    }

    goBack() {
        this.router.navigate(['/admin/announcement/list']);
    }

    goToEdit() {
        if (this.announcementId) {
            this.router.navigate(['/admin/announcement/edit'], { queryParams: { id: this.announcementId } });
        }
    }
}