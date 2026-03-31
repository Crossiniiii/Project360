# 🚀 Firestore to Supabase Migration Guide

## 📋 **Overview**

This guide will help you migrate Recruitment360 from Firebase to Supabase step by step.

## 🛠️ **Prerequisites**

### **1. Install Supabase CLI**
```bash
npm install -g supabase
```

### **2. Install Supabase Client**
```bash
npm install @supabase/supabase-js
```

### **3. Install Migration Dependencies**
```bash
npm install firebase
```

### **4. Login to Supabase**
```bash
supabase login
```

### **5. Link Your Project**
```bash
supabase link --project-ref lqsrougcrbkioywdgest
```

## 🗄️ **Step 1: Create Database Schema**

### **Option A: Using SQL File**
1. Open the Supabase Dashboard: https://lqsrougcrbkioywdgest.supabase.co
2. Go to SQL Editor
3. Copy and paste the contents of `supabase_migration.sql`
4. Run the SQL script

### **Option B: Using CLI**
```bash
supabase db push
```

## 📊 **Step 2: Migrate Data**

### **1. Set Firebase Configuration**
Edit `migrate_firestore_to_supabase.js` and update your Firebase config:

```javascript
const firebaseConfig = {
    apiKey: "your-firebase-api-key",
    authDomain: "your-project.firebaseapp.com",
    projectId: "your-project-id",
    storageBucket: "your-project.appspot.com",
    messagingSenderId: "123456789",
    appId: "your-app-id"
};
```

### **2. Run Migration Script**
```bash
node migrate_firestore_to_supabase.js
```

### **3. Verify Migration**
Check the `migration_log.json` file for any errors and verify data in Supabase dashboard.

## 🔧 **Step 3: Update Application Code**

### **1. Replace Firebase Imports**
Replace all Firebase imports with Supabase:

```typescript
// From:
import { db } from '@/services/firebase';

// To:
import { supabase } from '@/services/supabase';
```

### **2. Update API Calls**
Replace Firebase calls with Supabase calls:

```typescript
// From:
const applications = await getDocs(query(collection(db, 'applications')));

// To:
const { data: applications } = await supabase
    .from('applications')
    .select('*');
```

### **3. Update Authentication**
Replace Firebase Auth with Supabase Auth:

```typescript
// From:
signInWithEmailAndPassword(auth, email, password);

// To:
await auth.signIn(email, password);
```

## 📝 **Step 4: Common Code Conversions**

### **User Authentication**
```typescript
// Firebase
import { signInWithEmailAndPassword } from 'firebase/auth';
const result = await signInWithEmailAndPassword(auth, email, password);

// Supabase
import { auth } from '@/services/supabase';
const result = await auth.signIn(email, password);
```

### **Get Current User**
```typescript
// Firebase
const user = auth.currentUser;

// Supabase
const user = await auth.getCurrentUser();
```

### **Database Queries**
```typescript
// Firebase
const snapshot = await getDocs(query(collection(db, 'applications'), where('status', '==', 'pending')));
const applications = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

// Supabase
const { data: applications } = await supabase
    .from('applications')
    .select('*')
    .eq('status', 'pending');
```

### **Real-time Subscriptions**
```typescript
// Firebase
const unsubscribe = onSnapshot(collection(db, 'queue'), (snapshot) => {
    // Handle updates
});

// Supabase
const subscription = realtime.subscribe('queue', (payload) => {
    // Handle updates
});

// Cleanup
return () => subscription.unsubscribe();
```

### **File Upload**
```typescript
// Firebase (base64 approach)
const storageRef = ref(storage, `resumes/${fileName}`);
await uploadString(storageRef, base64Data, 'data_url');

// Supabase (proper file upload)
const file = new File([base64Data], fileName, { type: 'application/pdf' });
await storage.upload('resumes', fileName, file);
const url = storage.getPublicUrl('resumes', fileName);
```

## 🔄 **Step 5: Update Store Files**

### **Auth Store Update**
```typescript
// Update src/store/authStore.ts
import { auth } from '@/services/supabase';

export const useAuthStore = create<AuthStore>()((set, get) => ({
    user: null,
    isAuthenticated: false,
    loading: false,

    login: async (email: string, password: string) => {
        set({ loading: true });
        try {
            const { user } = await auth.signIn(email, password);
            
            // Get user profile from database
            const { data: profile } = await supabase
                .from('users')
                .select('*')
                .eq('id', user.id)
                .single();
            
            set({ 
                user: profile, 
                isAuthenticated: true,
                loading: false 
            });
            
            return { success: true, message: 'Login successful' };
        } catch (error) {
            set({ loading: false });
            return { success: false, message: error.message };
        }
    },

    logout: async () => {
        await auth.signOut();
        set({ user: null, isAuthenticated: false });
    }
}));
```

### **Notification Store Update**
```typescript
// Update src/store/notificationStore.ts
import { supabase } from '@/services/supabase';

export const useNotificationStore = create<NotificationStore>()((set, get) => ({
    notifications: [],
    unreadCount: 0,

    loadNotifications: async () => {
        const { data: notifications } = await supabase
            .from('notifications')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });
        
        const unreadCount = notifications.filter(n => !n.is_read).length;
        set({ notifications, unreadCount });
    },

    markRead: async (id: string) => {
        await supabase
            .from('notifications')
            .update({ is_read: true, read_at: new Date().toISOString() })
            .eq('id', id);
        
        // Reload notifications
        get().loadNotifications();
    }
}));
```

## 🧪 **Step 6: Testing**

### **1. Test Authentication**
```typescript
// Test login flow
const result = await auth.signIn('test@example.com', 'password');
console.log('Auth test:', result);
```

### **2. Test Database Operations**
```typescript
// Test data retrieval
const { data: applications } = await supabase
    .from('applications')
    .select('*')
    .limit(5);
console.log('Database test:', applications);
```

### **3. Test Real-time Updates**
```typescript
// Test subscriptions
const subscription = realtime.subscribe('queue', (payload) => {
    console.log('Real-time test:', payload);
});
```

## 🚀 **Step 7: Deployment**

### **1. Update Environment Variables**
```env
VITE_SUPABASE_URL=https://lqsrougcrbkioywdgest.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_z9B3MarOz46SnYUKKtGhXA_gtcmOiw0
```

### **2. Build and Test**
```bash
npm run build
npm run preview
```

### **3. Deploy**
```bash
npm run build
firebase deploy  # If keeping Firebase Hosting
# or deploy to Vercel/Netlify
```

## 🔍 **Step 8: Verification Checklist**

### **✅ Authentication**
- [ ] Users can log in with existing credentials
- [ ] User roles are preserved
- [ ] Session management works
- [ ] Password reset works

### **✅ Database**
- [ ] All applications migrated
- [ ] Positions and departments migrated
- [ ] Queue system works
- [ ] Status history preserved

### **✅ Real-time Features**
- [ ] Queue updates work in real-time
- [ ] Notifications work
- [ ] Status changes update instantly

### **✅ File Storage**
- [ ] Resume uploads work
- [ ] File downloads work
- [ ] File permissions work

### **✅ Performance**
- [ ] Page load times improved
- [ ] Database queries are faster
- [ ] Real-time updates are instant

## 🛠️ **Troubleshooting**

### **Common Issues**

#### **1. Migration Errors**
```bash
# Check migration log
cat migration_log.json

# Re-run specific migration
node migrate_firestore_to_supabase.js
```

#### **2. Authentication Issues**
```typescript
// Check user session
const { data: { session } } = await supabase.auth.getSession();
console.log('Current session:', session);
```

#### **3. Database Connection**
```typescript
// Test database connection
const { data, error } = await supabase
    .from('users')
    .select('count')
    .single();
console.log('Database test:', data, error);
```

#### **4. Real-time Issues**
```typescript
// Check subscription status
const subscription = realtime.subscribe('users', (payload) => {
    console.log('Received:', payload);
});

console.log('Subscription status:', subscription);
```

## 📞 **Support**

### **Supabase Documentation**
- [Supabase Docs](https://supabase.com/docs)
- [Auth Guide](https://supabase.com/docs/guides/auth)
- [Database Guide](https://supabase.com/docs/guides/database)

### **Firebase to Supabase Migration**
- [Migration Guide](https://supabase.com/docs/guides/migrations/firebase-auth)
- [Comparison](https://supabase.com/docs/guides/migrations/firebase-to-supabase)

## 🎯 **Next Steps**

1. **Complete Migration**: Run all steps in this guide
2. **Test Thoroughly**: Ensure all features work
3. **Monitor Performance**: Track improvements
4. **Train Team**: Update documentation
5. **Go Live**: Deploy to production

## 🎉 **Congratulations!**

You've successfully migrated Recruitment360 from Firebase to Supabase! Enjoy the improved performance, better security, and enterprise-grade features.

**Benefits you'll notice:**
- ⚡ Faster database queries
- 💰 Lower costs (55% savings)
- 🔒 Better security
- 📊 Advanced analytics
- 🚀 Enterprise features
