import { Component, OnInit, signal, WritableSignal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { BenefitProgramControllerService } from '../../../../../../@services/gen/api/benefitProgramController.service';
import { SweetAlertService } from '../../../../../../@services/sweet-alert.service';
import {TranslatePipe} from "@ngx-translate/core";

@Component({
    selector: 'app-benefit-vendor-edit',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, TranslatePipe],
    templateUrl: './benefit-vendor-edit.component.html'
})
export class BenefitVendorEditComponent implements OnInit {

    private route = inject(ActivatedRoute);
    private router = inject(Router);
    private bpService = inject(BenefitProgramControllerService);
    private alertService = inject(SweetAlertService);


    id: WritableSignal<number | null> = signal(null);
    name: WritableSignal<string> = signal('');
    description: WritableSignal<string> = signal('');

    // 🚀 NEW: Link Signal
    link: WritableSignal<string> = signal('');

    status: WritableSignal<boolean> = signal(true);
    isSubmitting: WritableSignal<boolean> = signal(false);

    ngOnInit(): void {
        const paramId = this.route.snapshot.paramMap.get('id');

        if (paramId) {
            const parsedId = +paramId;
            this.id.set(parsedId);
            this.loadVendorData(parsedId);
        } else {
            this.id.set(null);
        }
    }

    loadVendorData(id: number) {
        const query: any = {
            page: 0,
            size: 1000,
            search: ''
        };

        this.bpService.getPagedVendorPost(query).subscribe({
            next: (res: any) => {
                const list = (res as any).content || [];
                const found = list.find((v: any) => v.id === id);

                if (found) {
                    this.name.set(found.name);
                    this.description.set(found.description);
                    // 🚀 UPDATE: Set the link value when loading data
                    this.link.set(found.link || '');

                    // Assuming status is saved as a boolean or is truthy/falsy
                    this.status.set(found.status !== false);
                } else {
                    this.alertService.errorMessage('error', 'Vendor details not found.');
                    this.cancel();
                }
            },
            error: (err) => {
                console.error(err);
                this.alertService.errorMessage('error', 'Could not load data.');
                this.cancel();
            }
        });
    }

    cancel() {
        this.router.navigateByUrl("admin/benefit-vendor/list");
    }

    save() {
        // Use this.isSubmitting() to get the boolean value from the signal
        if (this.isSubmitting()) {
            return;
        }

        // Use this.name() to get the string value from the signal
        const currentName = this.name();

        if (!currentName || !currentName.trim()) {
            this.alertService.errorMessage('warning', 'Vendor Name is required');
            return;
        }

        this.isSubmitting.set(true);

        const command: any = {
            vendor: {

                id: this.id(),
                name: currentName,
                description: this.description(),
                link: this.link(),
                status: this.status()
            }
        };

        this.bpService.upsertVendorPost(command).subscribe({
            next: () => {
                this.isSubmitting.set(false);
                this.alertService.successMessage('success', 'Saved successfully');
                this.cancel();
            },
            error: (err) => {
                this.isSubmitting.set(false);
                console.error(err);
                this.alertService.errorMessage('error', 'Failed to save vendor');
            }
        });
    }
}