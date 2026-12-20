import { Component, Input, Output, EventEmitter, OnChanges } from '@angular/core';
import { FullCalendarModule, CalendarOptions } from '@fullcalendar/angular';
import timeGrid from '@fullcalendar/angular/timegrid';
import interaction from '@fullcalendar/angular/interaction';
import classic from '@fullcalendar/angular/themes/classic';
type Row = Record<string, any>;
@Component({
  selector: 'df-week',
  imports: [FullCalendarModule],
  template: '<full-calendar [options]="options" />',
  styles: [':host{display:block;min-width:0;margin:1rem 0}'],
})
export class Week implements OnChanges {
  @Input() bookings: Row[] = [];
  @Input() allowMove = false;
  @Output() inspect = new EventEmitter<Row>();
  @Output() move = new EventEmitter<{ booking: Row; day: string }>();
  options: CalendarOptions = {};
  ngOnChanges() {
    this.options = {
      plugins: [timeGrid, interaction, classic],
      initialView: 'timeGridWeek',
      locale: 'es',
      timeZone: 'America/Bogota',
      initialDate: new Date().toISOString(),
      slotMinTime: '06:00',
      slotMaxTime: '21:00',
      allDaySlot: false,
      headerToolbar: { start: 'prev,next', center: 'title', end: '' },
      events: this.bookings.map((b) => ({
        id: b['id'],
        start: b['startsAt'],
        end: b['endsAt'],
        title: b['course'] + ' · ' + b['teacher'],
        editable: this.allowMove && b['status'] === 'BOOKED',
      })),
      eventDurationEditable: false,
      eventClick: (info) => {
        const b = this.bookings.find((b) => b['id'] === info.event.id);
        if (b) this.inspect.emit(b);
      },
      eventDrop: (info) => {
        const day = info.event.startStr.slice(0, 10);
        info.revert();
        const b = this.bookings.find((b) => b['id'] === info.event.id);
        if (b) this.move.emit({ booking: b, day });
      },
    };
  }
}
