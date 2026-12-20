package co.driveflow.shared;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import co.driveflow.identity.Actor;
import static co.driveflow.shared.ApiError.require;
@Component
public class Store {
    @org.springframework.beans.factory.annotation.Autowired org.springframework.context.ApplicationEventPublisher events; public final JdbcTemplate db;
    public Store(JdbcTemplate db){this.db=db;}
    public List<Map<String,Object>> rows(String sql,Object... args){return db.queryForList(sql,args);}
    public Map<String,Object> one(String sql,Object... args){var r=rows(sql,args);require(!r.isEmpty(),404,"Registro no disponible.");return r.getFirst();}
    public UUID id(String sql,Object... args){return db.queryForObject(sql,UUID.class,args);}
    public boolean yes(String sql,Object... args){return Boolean.TRUE.equals(db.queryForObject(sql,Boolean.class,args));}
    public void lock(){db.queryForList("select pg_advisory_xact_lock(31719001)");}
    public void audit(String action,String type,UUID object,UUID key){db.update("insert into audit_event(actor_id,action,object_type,object_id,request_id) values(?,?,?,?,?)",Actor.get().id(),action,type,object,key);events.publishEvent(new co.driveflow.messaging.Live.Invalidation(action));}
}

