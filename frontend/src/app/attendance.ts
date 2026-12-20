import { Component, Input, Output, EventEmitter, OnChanges } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
const skills = [
  ['PARKING', 'Estacionamiento'],
  ['SIGNALS', 'Señalización'],
  ['CONTROL', 'Control'],
  ['SLOPES', 'Pendientes'],
  ['OBSERVATION', 'Observación'],
];
type Roster = { id: string; name: string; status: string };
export interface AttendanceMark {
  bookingId: string;
  present: boolean;
  comments?: string;
  scores?: Record<string, number>;
}
function row() {
  return new FormGroup({
    state: new FormControl('', { nonNullable: true, validators: Validators.required }),
    comments: new FormControl('', { nonNullable: true }),
    scores: new FormArray(skills.map(() => new FormControl<number | null>(null))),
  });
}
@Component({
  selector: 'df-attendance',
  imports: [ReactiveFormsModule],
  template: ` <form class="panel" [formGroup]="group" (ngSubmit)="submit()">
    <h2>Asistencia y evaluación</h2>
    <div formArrayName="marks">
      @for (r of roster; track r.id; let i = $index) {
        <article [formGroupName]="i">
          <h3>{{ r.name }}</h3>
          <label
            >Asistencia<select formControlName="state">
              <option value="">Seleccionar</option>
              <option value="yes">Presente</option>
              <option value="no">Ausente</option>
            </select></label
          >
          @if (marks.at(i).controls.state.value === 'yes' && kind === 'PRACTICE') {
            <div class="filters" formArrayName="scores">
              @for (s of skills; track s[0]; let j = $index) {
                <label
                  >{{ s[1] }}<input type="number" min="1" max="5" required [formControlName]="j"
                /></label>
              }
            </div>
            <label
              >Observación<textarea required maxlength="1000" formControlName="comments"></textarea>
            </label>
          }
        </article>
      }
    </div>
    @if (error) {
      <p role="alert">{{ error }}</p>
    }
    <button [disabled]="busy || finished">Cerrar clase</button>
  </form>`,
})
export class Attendance implements OnChanges {
  @Input() roster: Roster[] = [];
  @Input() kind = '';
  @Input() busy = false;
  @Input() finished = false;
  @Input() draftKey = '';
  @Output() closeClass = new EventEmitter<AttendanceMark[]>();
  skills = skills;
  error = '';
  marks = new FormArray<ReturnType<typeof row>>([]);
  group = new FormGroup({ marks: this.marks });
  private previous = '';
  constructor() {
    this.group.valueChanges.subscribe(() => {
      if (this.draftKey && !this.finished)
        sessionStorage.setItem(this.draftKey, JSON.stringify(this.marks.getRawValue()));
    });
  }
  ngOnChanges() {
    const signature = this.roster.map((r) => r.id).join() + this.draftKey;
    if (signature === this.previous) return;
    this.previous = signature;
    this.marks.clear({ emitEvent: false });
    this.roster.forEach(() => this.marks.push(row(), { emitEvent: false }));
    try {
      const stored = JSON.parse(sessionStorage.getItem(this.draftKey) ?? 'null');
      if (Array.isArray(stored) && stored.length === this.marks.length)
        this.marks.patchValue(stored, { emitEvent: false });
    } catch {}
  }
  submit() {
    this.error = '';
    const output: AttendanceMark[] = [];
    for (const [i, mark] of this.marks.getRawValue().entries()) {
      if (!mark.state) {
        this.error = 'Indica la asistencia de cada persona.';
        return;
      }
      const entry: AttendanceMark = { bookingId: this.roster[i].id, present: mark.state === 'yes' };
      if (entry.present && this.kind === 'PRACTICE') {
        if (
          !mark.comments.trim() ||
          mark.scores.some((n) => n === null || !Number.isInteger(n) || n < 1 || n > 5)
        ) {
          this.error = 'Escribe una observación y cinco notas entre 1 y 5.';
          return;
        }
        entry.comments = mark.comments;
        entry.scores = Object.fromEntries(skills.map(([key], j) => [key, mark.scores[j]!]));
      }
      output.push(entry);
    }
    this.closeClass.emit(output);
  }
}
