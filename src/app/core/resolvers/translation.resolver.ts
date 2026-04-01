import {Injectable} from '@angular/core';
import {Observable, Observer, of} from 'rxjs';
import {ActivatedRouteSnapshot, Resolve, RouterStateSnapshot} from '@angular/router';
import {TranslateService} from "@ngx-translate/core";

@Injectable({
    providedIn: 'root'
})
export class TranslationResolver implements Resolve<Observable<any>> {


    constructor(private translationService: TranslateService) {
    }

    resolve(route: ActivatedRouteSnapshot, state: RouterStateSnapshot):
        Observable<Observable<any>> | Promise<Observable<any>> | Observable<any> {

        let lang = "ms";
        let reloadTranslation = false;

        if (this.translationService.instant('init.token') === 'init.token') {
            reloadTranslation = true;
        }

        if (reloadTranslation == true) {

            return new Observable((observer: Observer<any>) => {

                this.translationService.getTranslation(lang).subscribe({
                    next: (elem) => {
                        // console.log(elem)
                    },
                    complete: () => {
                        observer.next(true);
                        observer.complete();
                    },
                    error: (e) => {
                        console.error(e);
                        observer.next(true);
                        observer.complete();
                    }
                });
            });

        }

        return of(true);
    }

}
