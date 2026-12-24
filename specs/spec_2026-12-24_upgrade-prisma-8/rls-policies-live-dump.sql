-- Recria RLS apos db update (gerado automaticamente a partir do estado live do banco)

ALTER TABLE "public"."Appointment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."AppointmentService" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."AuditLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Barbershop" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."BarbershopUser" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Service" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."WorkSchedule" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "appointment_insert" ON "public"."Appointment" AS PERMISSIVE FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "appointment_select_all" ON "public"."Appointment" AS PERMISSIVE FOR SELECT TO public USING (app_has_permission('appointments.read'::text));
CREATE POLICY "appointment_select_by_code" ON "public"."Appointment" AS PERMISSIVE FOR SELECT TO public USING (("lookupCode" = current_setting('app.lookup_code'::text, true)));
CREATE POLICY "appointment_select_own" ON "public"."Appointment" AS PERMISSIVE FOR SELECT TO public USING ((app_has_permission('schedule.read'::text) AND ("barberId" = current_setting('app.user_id'::text, true))));
CREATE POLICY "appointment_select_public_booking" ON "public"."Appointment" AS PERMISSIVE FOR SELECT TO public USING ((current_setting('app.public_booking'::text, true) = 'true'::text));
CREATE POLICY "appointment_service_insert" ON "public"."AppointmentService" AS PERMISSIVE FOR INSERT TO public WITH CHECK ((EXISTS ( SELECT 1
   FROM "Appointment" a
  WHERE ((a.id = "AppointmentService"."appointmentId") AND (a."lookupCode" = current_setting('app.lookup_code'::text, true))))));
CREATE POLICY "appointment_service_select_by_code" ON "public"."AppointmentService" AS PERMISSIVE FOR SELECT TO public USING ((EXISTS ( SELECT 1
   FROM "Appointment" a
  WHERE ((a.id = "AppointmentService"."appointmentId") AND (a."lookupCode" = current_setting('app.lookup_code'::text, true))))));
CREATE POLICY "audit_log_insert" ON "public"."AuditLog" AS PERMISSIVE FOR INSERT TO public WITH CHECK ((EXISTS ( SELECT 1
   FROM unnest(app_permissions_for_audit("AuditLog".entity, "AuditLog".action)) perm(perm)
  WHERE app_has_permission(perm.perm))));
CREATE POLICY "audit_log_select" ON "public"."AuditLog" AS PERMISSIVE FOR SELECT TO public USING (app_has_permission('audit.read'::text));
CREATE POLICY "barbershop_delete" ON "public"."Barbershop" AS PERMISSIVE FOR DELETE TO public USING (app_has_permission('barbershops.delete'::text));
CREATE POLICY "barbershop_insert" ON "public"."Barbershop" AS PERMISSIVE FOR INSERT TO public WITH CHECK (app_has_permission('barbershops.create'::text));
CREATE POLICY "barbershop_select" ON "public"."Barbershop" AS PERMISSIVE FOR SELECT TO public USING ((app_has_permission('barbershops.read'::text) OR app_has_permission('users.create'::text) OR app_has_permission('users.edit'::text)));
CREATE POLICY "barbershop_select_public" ON "public"."Barbershop" AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "barbershop_update" ON "public"."Barbershop" AS PERMISSIVE FOR UPDATE TO public USING (app_has_permission('barbershops.edit'::text)) WITH CHECK (app_has_permission('barbershops.edit'::text));
CREATE POLICY "barbershop_user_delete" ON "public"."BarbershopUser" AS PERMISSIVE FOR DELETE TO public USING (app_has_permission('users.edit'::text));
CREATE POLICY "barbershop_user_insert" ON "public"."BarbershopUser" AS PERMISSIVE FOR INSERT TO public WITH CHECK (app_has_permission('users.create'::text));
CREATE POLICY "barbershop_user_select" ON "public"."BarbershopUser" AS PERMISSIVE FOR SELECT TO public USING ((app_has_permission('users.read'::text) OR app_has_permission('barbershops.read'::text)));
CREATE POLICY "barbershop_user_select_own" ON "public"."BarbershopUser" AS PERMISSIVE FOR SELECT TO public USING (("userId" = current_setting('app.user_id'::text, true)));
CREATE POLICY "barbershop_user_select_public" ON "public"."BarbershopUser" AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "barbershop_user_update" ON "public"."BarbershopUser" AS PERMISSIVE FOR UPDATE TO public USING (app_has_permission('users.edit'::text)) WITH CHECK (app_has_permission('users.edit'::text));
CREATE POLICY "service_insert_all" ON "public"."Service" AS PERMISSIVE FOR INSERT TO public WITH CHECK (app_has_permission('services.createall'::text));
CREATE POLICY "service_insert_own" ON "public"."Service" AS PERMISSIVE FOR INSERT TO public WITH CHECK ((app_has_permission('services.createown'::text) AND (EXISTS ( SELECT 1
   FROM "BarbershopUser" bu
  WHERE ((bu."barbershopId" = "Service"."barbershopId") AND (bu."userId" = current_setting('app.user_id'::text, true)))))));
CREATE POLICY "service_select_all" ON "public"."Service" AS PERMISSIVE FOR SELECT TO public USING (app_has_permission('services.readall'::text));
CREATE POLICY "service_select_own" ON "public"."Service" AS PERMISSIVE FOR SELECT TO public USING ((app_has_permission('services.readown'::text) AND (EXISTS ( SELECT 1
   FROM "BarbershopUser" bu
  WHERE ((bu."barbershopId" = "Service"."barbershopId") AND (bu."userId" = current_setting('app.user_id'::text, true)))))));
CREATE POLICY "service_select_public" ON "public"."Service" AS PERMISSIVE FOR SELECT TO public USING (("deactivatedAt" IS NULL));
CREATE POLICY "service_update_all" ON "public"."Service" AS PERMISSIVE FOR UPDATE TO public USING (app_has_permission('services.editall'::text)) WITH CHECK (app_has_permission('services.editall'::text));
CREATE POLICY "service_update_own" ON "public"."Service" AS PERMISSIVE FOR UPDATE TO public USING ((app_has_permission('services.editown'::text) AND (EXISTS ( SELECT 1
   FROM "BarbershopUser" bu
  WHERE ((bu."barbershopId" = "Service"."barbershopId") AND (bu."userId" = current_setting('app.user_id'::text, true))))))) WITH CHECK ((app_has_permission('services.editown'::text) AND (EXISTS ( SELECT 1
   FROM "BarbershopUser" bu
  WHERE ((bu."barbershopId" = "Service"."barbershopId") AND (bu."userId" = current_setting('app.user_id'::text, true)))))));
CREATE POLICY "work_schedule_insert" ON "public"."WorkSchedule" AS PERMISSIVE FOR INSERT TO public WITH CHECK ((app_has_permission('schedules.editall'::text) OR app_has_permission('users.create'::text) OR app_has_permission('users.edit'::text)));
CREATE POLICY "work_schedule_select_all" ON "public"."WorkSchedule" AS PERMISSIVE FOR SELECT TO public USING (app_has_permission('schedules.readall'::text));
CREATE POLICY "work_schedule_select_own" ON "public"."WorkSchedule" AS PERMISSIVE FOR SELECT TO public USING ((app_has_permission('schedules.readown'::text) AND ("userId" = current_setting('app.user_id'::text, true))));
CREATE POLICY "work_schedule_select_public" ON "public"."WorkSchedule" AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "work_schedule_update_all" ON "public"."WorkSchedule" AS PERMISSIVE FOR UPDATE TO public USING (app_has_permission('schedules.editall'::text)) WITH CHECK (app_has_permission('schedules.editall'::text));
CREATE POLICY "work_schedule_update_own" ON "public"."WorkSchedule" AS PERMISSIVE FOR UPDATE TO public USING ((app_has_permission('schedules.editown'::text) AND ("userId" = current_setting('app.user_id'::text, true)))) WITH CHECK ((app_has_permission('schedules.editown'::text) AND ("userId" = current_setting('app.user_id'::text, true))));
