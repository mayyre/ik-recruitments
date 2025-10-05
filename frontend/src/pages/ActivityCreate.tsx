import React, { useEffect, useState } from "react";
import api from "../api";
import { useNavigate, useSearchParams } from "react-router-dom";

export default function ActivityCreate() {
  const [activities, setActivities] = useState<any[]>([]);
  const [statuses, setStatuses] = useState<any[]>([]);
  const [form, setForm] = useState({ flow: "", activity: "", status: "", note: "" });
  const [statusOptions, setStatusOptions] = useState<any[]>([]);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const flow = searchParams.get("flow");
    if (flow) setForm((s) => ({ ...s, flow }));
    // fetch both lists and set sensible defaults
    Promise.all([api.get("/api/activities/"), api.get("/api/statuses/")])
      .then(([a, s]) => {
        const acts = a.data || [];
        const stats = s.data || [];
        setActivities(acts);
        setStatuses(stats);
        // if no activity selected yet, pick the first one
        setForm((cur) => {
          const next = { ...cur };
          if (!next.activity && acts.length > 0) next.activity = String(acts[0].id);
          return next;
        });
      })
      .catch(() => {});
  }, [searchParams]);

  useEffect(() => {
    // update statusOptions based on selected activity
    if (!form.activity) {
      setStatusOptions([]);
      return;
    }
    const act = activities.find((a) => String(a.id) === String(form.activity));
    if (!act) return;
    // act.allowed_statuses is expected to be list of status ids
    const allowed = new Set((act.allowed_statuses || []).map((x: any) => String(x)));
    const opts = statuses.filter((s) => allowed.size === 0 || allowed.has(String(s.id)));
    setStatusOptions(opts);
    if (opts.length > 0) setForm((f) => ({ ...f, status: f.status || String(opts[0].id) }));
  }, [form.activity, activities, statuses]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value } = e.target;
    setForm((s) => ({ ...s, [name]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const payload = {
        candidate_flow: form.flow,
        activity: form.activity,
        status: form.status,
        note: form.note,
      };
      await api.post("/api/candidate-activities/", payload);
      navigate(-1);
    } catch (err: any) {
      console.error(err);
      alert("Failed to create activity");
    }
  }

  return (
    <div className="page">
      <h2>Add Activity</h2>
      <form onSubmit={submit} className="card">
        <div className="form-row-inline form-row-inline--nowrap">
          <div className="form-col form-col--xs" style={{ display: 'none' }}>
            <label>Flow ID</label>
            <input name="flow" value={form.flow} onChange={handleChange} />
          </div>

          <div className="form-col form-col--md">
            <label>Activity</label>
            <select name="activity" value={form.activity} onChange={handleChange} required>
              <option value="">Select activity</option>
              {activities.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-col form-col--sm">
            <label>Status</label>
            <select name="status" value={form.status} onChange={handleChange} required>
              <option value="">Select status</option>
              {statusOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-col form-col--lg">
            <label>Note</label>
            <textarea name="note" value={form.note} onChange={handleChange} />
          </div>

          <div className="form-col form-col--xs" style={{ alignSelf: 'end' }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn btn-primary">
                Add Activity
              </button>
              <button type="button" className="btn" onClick={() => navigate(-1)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
