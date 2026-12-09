import React from 'react';
import { useSelector } from 'react-redux';
import { Mail } from 'lucide-react';
import { useGetUserQuery } from '../store/features/authApi';
import EmailRegistryPanel from '../components/settings/EmailRegistryPanel';

export default function EmailTemplates() {
  const authUser = useSelector((state) => state.auth?.user);
  const { data: userData } = useGetUserQuery();
  const user = userData?.data || authUser;

  return (
    <div className="bg-black text-white min-h-screen p-6 font-inter space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#FF725E] to-[#FF9B8A] flex items-center justify-center shadow-lg shadow-[#FF725E]/25 shrink-0">
            <Mail className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold font-lexend text-white">
              Email Registry &amp; Previews
            </h1>
            <p className="text-gray-400 text-sm mt-0.5">
              See which scenarios have active email templates, spot missing notifications, and inspect previews in a modal.
            </p>
          </div>
        </div>
      </div>

      <EmailRegistryPanel adminEmail={user?.email || ''} />
    </div>
  );
}
