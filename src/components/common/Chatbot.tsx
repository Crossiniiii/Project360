import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Send, Bot, User } from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { ApplicationService } from '@/shared/services/ApplicationService';
import { Application } from '@/shared/types';
import { cn, formatDate, formatQueueNumber } from '@/shared/utils/formatters';

type ChatMsg = { id: string; role: 'bot' | 'user'; text: string; time: string };

type Intent =
  | 'status'
  | 'queue'
  | 'recruiter'
  | 'room'
  | 'list'
  | 'help'
  | 'feature_dashboard'
  | 'feature_applications'
  | 'feature_tracker'
  | 'feature_queue_monitor'
  | 'feature_notifications'
  | 'feature_profile'
  | 'unknown';

function useApplicantData() {
  const { user } = useAuthStore();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    
    const loadApplications = async () => {
      setLoading(true);
      try {
        const apps = await ApplicationService.getAll();
        const userApps = apps.filter(a => a.applicant_id === user.id);
        setApplications(userApps);
      } catch (error) {
        console.error('Failed to load applications:', error);
      } finally {
        setLoading(false);
      }
    };

    loadApplications();
  }, [user?.id]);

  return { user, applications, loading };
}

function summarizeApplication(app: Application) {
  const statusLabel = app.current_status.replace(/_/g, ' ');
  const qLabel = app.queue_number ? `Q${formatQueueNumber(app.queue_number)}` : 'PENDING';
  const recruiter = app.assigned_recruiter_name || 'Not assigned';
  const room = app.assigned_interview_room_name || 'Not assigned';
  const changed = formatDate(app.updated_at);
  return `• ${app.position_title} — ${statusLabel}
  • Queue: ${qLabel}
  • Recruiter: ${recruiter}
  • Room: ${room}
  • Updated: ${changed}`;
}

function buildStatusResponse(apps: Application[]): string {
  if (apps.length === 0) return 'I could not find any applications linked to your account.';
  if (apps.length === 1) return summarizeApplication(apps[0]);
  const header = 'You have multiple active submissions. Here are their current statuses:';
  const lines = apps.map(a => summarizeApplication(a)).join('\n\n');
  return `${header}\n\n${lines}`;
}

function buildQueueResponse(apps: Application[]): string {
  if (apps.length === 0) return 'No applications found.';
  const withQueue = apps.filter(a => a.queue_number !== undefined);
  if (withQueue.length === 0) return 'None of your applications have an assigned queue number yet.';
  if (apps.length === 1) return `Your queue number is ${formatQueueNumber(apps[0].queue_number!)} for ${apps[0].position_title}.`;
  const lines = withQueue.map(a => `• ${a.position_title}: ${formatQueueNumber(a.queue_number!)}`).join('\n');
  return `Here are your queue numbers:\n${lines}`;
}

function buildRecruiterResponse(apps: Application[]): string {
  if (apps.length === 0) return 'No applications found.';
  const assigned = apps.filter(a => !!a.assigned_recruiter_name);
  if (assigned.length === 0) return 'No recruiter has been assigned to your applications yet.';
  if (apps.length === 1) return `Your assigned recruiter is ${assigned[0].assigned_recruiter_name}.`;
  const lines = assigned.map(a => `• ${a.position_title}: ${a.assigned_recruiter_name}`).join('\n');
  return `Assigned recruiter per submission:\n${lines}`;
}

function buildFeatureResponse(intent: Intent, appsCount: number): string {
  if (intent === 'feature_dashboard') {
    return 'The Applicant Dashboard gives you a quick snapshot of your current journey: active applications, alerts, and shortcuts to key tools.';
  }
  if (intent === 'feature_applications') {
    return 'The My Submissions page lists all roles you applied for. You can filter by status, search by title, and open each card to jump into the live tracker.';
  }
  if (intent === 'feature_tracker') {
    return 'The Status Tracker page shows the detailed timeline of a single application, including every status change and queue movement in order.';
  }
  if (intent === 'feature_queue_monitor') {
    return 'Queue Status lets you see where you are in today’s interview queue. It highlights your queue number, assigned room, and whether you are waiting or in progress.';
  }
  if (intent === 'feature_notifications') {
    return 'Notifications appear under the bell icon in the top bar. You will see alerts for approvals, queue assignments, interview schedules, and other important changes.';
  }
  if (intent === 'feature_profile') {
    return 'The Security & Profile section lets you review and maintain your personal information so recruiters have the latest details about you.';
  }
  return buildHelpResponse(appsCount);
}

function buildHelpResponse(appsCount: number): string {
  return [
    'I can help with:',
    '• Check my application status',
    '• What is my queue number',
    '• Who is my recruiter',
    '• Which room am I assigned',
    appsCount > 1 ? '• List all my submissions' : undefined,
    '• Explain the My Submissions page',
    '• What is the Status Tracker',
    '• What is the Queue Status page',
    '• Where do notifications appear',
    '• What can I do on the Dashboard',
  ].filter(Boolean).join('\n');
}

function classifyIntent(text: string): Intent {
  const t = text.toLowerCase();
  if (/(queue status|queue monitor)/.test(t)) return 'feature_queue_monitor';
  if (/(status tracker|portal journey)/.test(t)) return 'feature_tracker';
  if (/(my submissions|my applications|submissions page)/.test(t)) return 'feature_applications';
  if (/(notifications? center|notification bell|alerts?)/.test(t)) return 'feature_notifications';
  if (/(dashboard)/.test(t)) return 'feature_dashboard';
  if (/(profile|account settings|security & profile|security and profile)/.test(t)) return 'feature_profile';
  if (/(status|update|progress)/.test(t)) return 'status';
  if (/(queue number|my queue|terminal id)/.test(t)) return 'queue';
  if (/(recruiter|agent|assigned)/.test(t)) return 'recruiter';
  if (/(room|interview)/.test(t)) return 'room';
  if (/(list|applications|submissions)/.test(t)) return 'list';
  if (/(help|what can|how)/.test(t)) return 'help';
  return 'unknown';
}

export function Chatbot() {
  const { user, applications } = useApplicantData();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const greet = `Hi${user?.full_name ? ` ${user.full_name.split(' ')[0]}` : ''}! How can I help you today?\n${buildHelpResponse(applications.length)}`;
    setMessages([
      { id: 'm-0', role: 'bot', text: greet, time: new Date().toLocaleTimeString() },
    ]);
  }, [open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);

  function reply(text: string) {
    const id = `m-${messages.length + 1}`;
    setMessages(m => [...m, { id, role: 'user', text, time: new Date().toLocaleTimeString() }]);
    const intent = classifyIntent(text);
    let botText = '';
    if (intent === 'status') botText = buildStatusResponse(applications);
    else if (intent === 'queue') botText = buildQueueResponse(applications);
    else if (intent === 'recruiter') botText = buildRecruiterResponse(applications);
    else if (intent === 'room') {
      if (applications.length === 0) botText = 'No applications found.';
      else {
        const withRoom = applications.filter(a => !!a.assigned_interview_room_name);
        if (withRoom.length === 0) botText = 'No interview room has been assigned yet.';
        else if (applications.length === 1) botText = `You are assigned to ${withRoom[0].assigned_interview_room_name}.`;
        else botText = `Assigned room per submission:\n${withRoom.map(a => `• ${a.position_title}: ${a.assigned_interview_room_name}`).join('\n')}`;
      }
    } else if (intent === 'list') {
      if (applications.length === 0) botText = 'You have no submissions yet.';
      else botText = applications.map(a => `• ${a.position_title} — ${a.current_status.replace(/_/g, ' ')}`).join('\n');
    } else if (intent === 'help') {
      botText = buildHelpResponse(applications.length);
    } else if (
      intent === 'feature_dashboard' ||
      intent === 'feature_applications' ||
      intent === 'feature_tracker' ||
      intent === 'feature_queue_monitor' ||
      intent === 'feature_notifications' ||
      intent === 'feature_profile'
    ) {
      botText = buildFeatureResponse(intent, applications.length);
    } else {
      botText = 'I did not quite get that. Try asking about your status, queue number, recruiter, assigned room, or a specific page like My Submissions or Queue Status.';
    }
    const botId = `m-${messages.length + 2}`;
    setMessages(m => [...m, { id: botId, role: 'bot', text: botText, time: new Date().toLocaleTimeString() }]);
  }

  return createPortal(
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-[70] px-4 py-3 bg-primary-600 text-white rounded-full shadow-xl hover:bg-primary-500 flex items-center gap-2"
        >
          <Bot size={18} />
          <span className="text-[11px] font-black uppercase tracking-widest">Ask Assistant</span>
        </button>
      )}
      {open && (
        <div className="fixed bottom-6 right-6 w-[360px] max-h-[70vh] bg-white rounded-xl border border-surface-200 shadow-2xl z-[70] flex flex-col">
          <div className="px-4 py-3 border-b border-surface-200 flex items-center justify-between bg-surface-50">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-md bg-primary-100 text-primary-600 flex items-center justify-center">
                <Bot size={16} />
              </div>
              <div className="leading-none">
                <p className="text-xs font-black text-surface-900 uppercase tracking-widest">Applicant Assistant</p>
                <p className="text-[10px] text-surface-400 font-bold uppercase tracking-widest">Beta</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="p-1 rounded-sm hover:bg-surface-100">
              <X size={16} />
            </button>
          </div>
          <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {messages.map(m => (
              <div key={m.id} className={cn('flex gap-2', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                {m.role === 'bot' && <div className="w-6 h-6 rounded-md bg-primary-100 text-primary-600 flex items-center justify-center shrink-0"><Bot size={14} /></div>}
                <div className={cn('max-w-[85%] rounded-lg px-3 py-2 text-[12px] leading-relaxed whitespace-pre-line', m.role === 'user' ? 'bg-primary-600 text-white' : 'bg-surface-50 border border-surface-200 text-surface-800')}>
                  {m.text}
                </div>
                {m.role === 'user' && <div className="w-6 h-6 rounded-md bg-surface-100 text-surface-500 flex items-center justify-center shrink-0"><User size={14} /></div>}
              </div>
            ))}
          </div>
          <div className="p-3 border-t border-surface-200 bg-surface-50">
            <div className="flex items-center gap-2">
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && input.trim()) { reply(input.trim()); setInput(''); } }}
                placeholder="Type your question…"
                className="flex-1 bg-white border border-surface-200 rounded-md px-3 py-2 text-[12px] outline-none focus:border-primary-500"
              />
              <button
                disabled={!input.trim()}
                onClick={() => { if (input.trim()) { reply(input.trim()); setInput(''); } }}
                className="px-3 py-2 bg-primary-600 text-white rounded-md text-[12px] font-black uppercase tracking-widest hover:bg-primary-500 disabled:opacity-50"
              >
                <Send size={14} />
              </button>
            </div>
            <div className="mt-2 flex gap-2 flex-wrap">
              {[
                'Check my status',
                'What is my queue number',
                'Explain My Submissions page',
                'What is the Queue Status page',
                'Help',
              ].map((q, i) => (
                <button key={i} onClick={() => reply(q)} className="text-[10px] px-2 py-1 bg-surface-100 text-surface-700 rounded-sm hover:bg-surface-200">
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>,
    document.body
  );
}
