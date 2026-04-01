import {Component, Input, OnDestroy, OnInit, ViewChild,} from "@angular/core";
import {CommonControllerService, CountryCode, Postcode, StateCode,} from "@services/gen";
import {TranslatePipe} from "@ngx-translate/core";
import {NgIf} from "@angular/common";
import {FormsModule, NgForm} from "@angular/forms";
import {NgLabelTemplateDirective, NgOptionTemplateDirective, NgSelectComponent,} from "@ng-select/ng-select";
import {catchError, debounceTime, distinctUntilChanged, of, Subject, Subscription, switchMap, takeUntil,} from "rxjs";

@Component({
  selector: "app-address-emergency-contact-2",
  standalone: true,
  imports: [
    TranslatePipe,
    FormsModule,
    NgSelectComponent,
    NgOptionTemplateDirective,
    NgLabelTemplateDirective,
    NgIf,
  ],
  templateUrl: "./addressEmergencyContact2.component.html",
  styleUrl: "./addressEmergencyContact2.component.scss",
})
export class AddressEmergencyContact2Component implements OnInit, OnDestroy {
  @Input() userDto: any;
  @Input() form: any;
  @ViewChild("childForm") childForm!: NgForm;

  postcodeOptions: Postcode[] = [];
  searchQuery = "";
  countries: CountryCode[] = [];
  states: StateCode[] = [];

  private searchSubject = new Subject<string>();
  private searchSubscription!: Subscription;
  private destroy$ = new Subject<void>();

  constructor(private commonControllerService: CommonControllerService) {
    this.getState();
    this.getCountry();
  }

  ngOnInit() {
    if (this.userDto?.userProfile?.emergencyContactPostcode2) {
      // Assuming this returns a single postcode object with postcode, city, and stateName
      const initialPostcode =
        this.userDto?.userProfile?.emergencyContactPostcode2;
      if (initialPostcode) {
        console.log(initialPostcode);
        this.loadInitialPostcode(initialPostcode);
      }
    }

    this.searchSubscription = this.searchSubject
      .pipe(
        debounceTime(300), // wait 300ms pause in events
        distinctUntilChanged(), // only emit if value changed
        switchMap((searchTerm) =>
          this.commonControllerService
            .getPostcodeByPostcodeGet(searchTerm)
            .pipe(
              catchError((err) => {
                console.error("Failed to load postcodes", err);
                return of([]); // return empty array on error
              }),
            ),
        ),
        takeUntil(this.destroy$),
      )
      .subscribe((results) => {
        this.postcodeOptions = results;
      });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadInitialPostcode(postcode: string) {
    this.commonControllerService
      .getPostcodeByPostcodeGet(postcode)
      .subscribe((res) => {
        if (res && res.length > 0) {
          this.postcodeOptions = [res[0]];
          // Assign full postcode object for ng-select to display properly
          this.userDto.userProfile.postcode = res[0].postcode; // if binding by string
          // OR if you bind by object:
          // this.userDto.userProfile.postcodeObj = res[0];
        }
      });
  }

  validateForm(): boolean {
    Object.values(this.childForm.controls).forEach((control) =>
      control.markAsTouched(),
    );
    return this.childForm.valid;
  }

  getCountry() {
    this.commonControllerService.getCountriesGet().subscribe(
      (res) => {
        this.countries = res;
      },
      (error) => {
        console.log(error);
      },
    );
  }

  getState() {
    this.commonControllerService.getStatesGet().subscribe(
      (res) => {
        this.states = res;
      },
      (error) => {
        console.log(error);
      },
    );
  }

  searchPostcodes(query: string) {
    if (!query || query.length < 2) {
      this.postcodeOptions = [];
      return;
    }

    this.getPostCode(query["term"]);
  }

  getPostCode(search: string) {
    if (search && search.trim().length >= 4) {
      this.searchSubject.next(search);
    } else {
      // Clear postcode options if less than 4 characters
      this.postcodeOptions = [];
    }
  }

  onPostcodeSelect(selected: Postcode) {
    this.userDto.userProfile.emergencyContactPostcode2 = selected.postcode;
    this.userDto.userProfile.emergencyContactCity2 = selected.city;
    this.userDto.userProfile.emergencyContactStateName2 = selected.stateName;
    this.userDto.userProfile.emergencyContactStateId2 = selected.stateId;
    this.userDto.userProfile.emergencyContactCountryName2 =
      this.getCountryById(1)?.description;
    this.userDto.userProfile.emergencyContactCountryId2 =
      this.getCountryById(1)?.id;
  }

  getCountryById(id): CountryCode {
    return this.countries.find((s) => s.id == id);
  }
}
