
import { User, Usage, Limits } from '../types';

// Mock DB Initial State
const DEFAULT_PLANS = [
  { id: 1, name: 'Free', limits: { images_limit: 5, videos_limit: 1, ai_limit: 10, export_limit: 3 } },
  { id: 2, name: 'Pro', limits: { images_limit: 50, videos_limit: 10, ai_limit: 100, export_limit: 50 } }
];

const getDB = (key: string) => JSON.parse(localStorage.getItem(`kanha_${key}`) || '[]');
const setDB = (key: string, data: any) => localStorage.setItem(`kanha_${key}`, JSON.stringify(data));

// Initialize Mock Data
if (!localStorage.getItem('kanha_users')) {
  setDB('users', [
    { id: 1, name: 'Admin Node', email: 'admin@kanhapixa.com', password: 'password', role: 'admin', plan_id: 2 },
    { id: 2, name: 'Creative User 1', email: 'user_1@kanhapixa.com', password: 'password', role: 'user', plan_id: 2 }
  ]);
}

export const request = async (action: string, data?: any): Promise<any> => {
  await new Promise(r => setTimeout(r, 400));
  const users = getDB('users');
  const currentUser = JSON.parse(localStorage.getItem('user') || 'null');

  switch (action) {
    case 'login':
      const user = users.find((u: any) => u.email === data.email && u.password === data.password);
      if (!user) throw new Error("Invalid credentials");
      const plan = DEFAULT_PLANS.find(p => p.id === user.plan_id);
      return { user: { ...user, plan_name: plan?.name }, token: 'mock_jwt_token' };

    case 'register':
      if (users.find((u: any) => u.email === data.email)) throw new Error("User exists");
      const newUser = { id: Date.now(), ...data, role: 'user', plan_id: 1 };
      setDB('users', [...users, newUser]);
      return { success: true };

    case 'check_usage':
      if (!currentUser) return null;
      const uPlan = DEFAULT_PLANS.find(p => p.id === currentUser.plan_id);
      const usages = getDB('usage');
      const today = new Date().toISOString().split('T')[0];
      let userUsage = usages.find((u: any) => u.user_id === currentUser.id && u.date === today);
      
      if (!userUsage) {
        userUsage = { user_id: currentUser.id, date: today, images_used: 0, videos_used: 0, ai_used: 0, exports_used: 0 };
        setDB('usage', [...usages, userUsage]);
      }
      return { usage: userUsage, limits: uPlan?.limits };

    case 'consume_credit':
      const currentUsages = getDB('usage');
      const date = new Date().toISOString().split('T')[0];
      const idx = currentUsages.findIndex((u: any) => u.user_id === currentUser.id && u.date === date);
      const planInfo = DEFAULT_PLANS.find(p => p.id === currentUser.plan_id);
      
      const key = `${data.type}_used` as keyof Usage;
      const limitKey = `${data.type}_limit` as keyof Limits;

      if (currentUsages[idx][key] >= (planInfo?.limits[limitKey] || 0)) {
        return { allowed: false, message: `Daily ${data.type} limit reached. Upgrade for more pixels!` };
      }

      currentUsages[idx][key]++;
      setDB('usage', currentUsages);
      return { allowed: true };

    case 'admin_users':
      return users.map((u: any) => ({ ...u, plan_name: DEFAULT_PLANS.find(p => p.id === u.plan_id)?.name }));

    default:
      return {};
  }
};

export const consumeCredit = async (type: 'images' | 'videos' | 'ai' | 'exports') => {
  const res = await request('consume_credit', { type });
  if (!res.allowed) throw new Error(res.message);
  return true;
};
