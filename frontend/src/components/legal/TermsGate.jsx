import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { TermsModal } from "@/components/legal/TermsModal";
import { acceptTerms } from "@/services/legal.service";
import useAuthStore from "@/stores/auth.store";
import { getErrorMessage } from "@/utils/getErrorMessage";

/** A signed-in user who hasn't agreed to the current terms sees TermsModal in accept mode over the dashboard. */
export function TermsGate() {
  const mustAcceptTerms = useAuthStore((s) => s.mustAcceptTerms);
  const logout = useAuthStore((s) => s.logout);
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);
  if (!mustAcceptTerms) return null;

  const agree = async (version) => {
    setPending(true);
    setError(null);
    try {
      await acceptTerms(version);
      useAuthStore.setState({ mustAcceptTerms: false });
      queryClient.invalidateQueries(); // pages behind the terms were refused until now
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your agreement. Please try again."));
    } finally {
      setPending(false);
    }
  };

  return <TermsModal mode="accept" pending={pending} error={error} onAgree={agree} onSignOut={logout} />;
}
