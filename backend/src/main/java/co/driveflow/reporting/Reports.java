package co.driveflow.reporting;
import co.driveflow.shared.Store;
import co.driveflow.identity.Actor;
import java.time.OffsetDateTime;
import java.util.*;
import org.springframework.web.bind.annotation.*;
import static co.driveflow.shared.ApiError.require;
@RestController @RequestMapping("/api/v1")
public class Reports {
    final Store s;public Reports(Store s){this.s=s;}
    @GetMapping("/reports/summary") public Object summary(@RequestParam OffsetDateTime from,@RequestParam OffsetDateTime to){
        Actor.get().only("ADMIN");require(to.isAfter(from),422,"Intervalo inválido.");
        return s.one("""
            with p as (select ?::timestamptz lo,?::timestamptz hi),
            w as (select coalesce(sum(extract(epoch from least(ends_at,hi)-greatest(starts_at,lo))),0) duration
            from work_window,p where starts_at<hi and ends_at>lo),
            blocked as (select coalesce(sum(extract(epoch from least(e.ends_at,w.ends_at,hi)-greatest(e.starts_at,w.starts_at,lo))),0) duration
            from calendar_event e join work_window w using(instructor_id) cross join p where e.kind='INSTRUCTOR_BLOCK' and e.status<>'CANCELLED'
            and greatest(e.starts_at,w.starts_at,lo)<least(e.ends_at,w.ends_at,hi)),
            classes as (select count(*) filter(where status='FINISHED') taught,coalesce(sum(extract(epoch from least(ends_at,hi)-greatest(starts_at,lo))),0) duration
            from calendar_event,p where kind in('THEORY','PRACTICE') and status<>'CANCELLED' and starts_at<hi and ends_at>lo),
            attendance as (select count(*) filter(where status='ABSENT') missed,count(*) total from booking,p where status in('ABSENT','ATTENDED') and starts_at>=lo and starts_at<hi)
            select taught,classes.duration/nullif(w.duration-blocked.duration,0) occupancy,missed::numeric/nullif(total,0) absence from w,blocked,classes,attendance
            """,from,to);
    }
    @GetMapping("/audit") public Object audit(@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="50") int size){
        Actor.get().only("ADMIN");require(page>=0&&size>0&&size<=100,422,"Paginación inválida.");
        return s.rows("select id,actor_id,action,object_type,object_id,occurred_at from audit_event order by occurred_at desc,id desc limit ? offset ?",size,(long)page*size);
    }
}
