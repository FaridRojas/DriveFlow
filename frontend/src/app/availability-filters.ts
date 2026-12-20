import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  DestroyRef,
  inject,
} from '@angular/core';
import { ReactiveFormsModule, FormControl, FormGroup } from '@angular/forms';
import { distinctUntilChanged } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
export interface Filters {
  kind: string;
  date: string;
  transmission: string;
  instructor: string;
  week: boolean;
}
@Component({
  selector: 'df-filters',
  imports: [ReactiveFormsModule],
  template: ` <div class="filters" [formGroup]="form">
    <label
      >Modalidad<select formControlName="kind">
        <option value="PRACTICE">Práctica</option>
        <option value="THEORY">Teoría</option>
      </select></label
    >
    <label>Desde<input type="date" formControlName="date" /></label>
    @if (form.controls.kind.value === 'PRACTICE') {
      <label
        >Transmisión<select formControlName="transmission">
          <option value="">Todas</option>
          <option value="AUTOMATIC">Automático</option>
          <option value="MANUAL">Manual</option>
        </select></label
      >
    }
    <label
      >Instructor<select formControlName="instructor">
        <option value="">Todos</option>
        @for (t of teachers; track t['id']) {
          <option [value]="t['id']">{{ t['name'] }}</option>
        }
      </select></label
    >
    <label
      >Vista<select formControlName="week">
        <option [ngValue]="false">Lista diaria</option>
        <option [ngValue]="true">Lista semanal</option>
      </select></label
    >
  </div>`,
})
export class AvailabilityFilters implements OnChanges {
  @Input({ required: true }) value!: Filters;
  @Input() teachers: Record<string, any>[] = [];
  @Input() moving = false;
  @Output() update = new EventEmitter<Filters>();
  form = new FormGroup({
    kind: new FormControl('PRACTICE', { nonNullable: true }),
    date: new FormControl('', { nonNullable: true }),
    transmission: new FormControl('', { nonNullable: true }),
    instructor: new FormControl('', { nonNullable: true }),
    week: new FormControl(false, { nonNullable: true }),
  });
  constructor() {
    this.form.valueChanges
      .pipe(
        distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => {
        const f = this.form.getRawValue();
        if (f.kind === 'THEORY') f.transmission = '';
        if (f.date) this.update.emit(f);
      });
  }
  ngOnChanges() {
    this.form.patchValue(this.value, { emitEvent: false });
    if (this.moving) this.form.controls.kind.disable({ emitEvent: false });
    else this.form.controls.kind.enable({ emitEvent: false });
  }
}
