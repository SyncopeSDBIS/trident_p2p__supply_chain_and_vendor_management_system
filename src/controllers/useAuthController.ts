import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { authService } from "@/services/authService";
import { getDefaultRouteForRole } from "@/lib/rbac";
import { AuthLoginRequest, UserMeResponse } from "@/models/auth.models";
import { ProblemDetail } from "@/models/problem-detail.models";

export function useAuthController() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [errorProblem, setErrorProblem] = useState<ProblemDetail | null>(null);

  const loginMutation = useMutation({
    mutationFn: (payload: AuthLoginRequest & { keepSignedIn?: boolean }) =>
      authService.login(
        { username: payload.username, password: payload.password },
        { keepSignedIn: payload.keepSignedIn }
      ),
    onSuccess: (data) => {
      setErrorProblem(null);
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
      navigate(getDefaultRouteForRole(data.role));
    },
    onError: (err: ProblemDetail) => {
      setErrorProblem(err);
    },
  });

  const meQuery = useQuery<UserMeResponse>({
    queryKey: ["currentUser"],
    queryFn: () => authService.getMe(),
    enabled: authService.isAuthenticated(),
    retry: 1,
  });

  const handleLogout = () => {
    authService.logout();
    queryClient.clear();
    navigate("/login");
  };

  return {
    login: loginMutation.mutate,
    isLoggingIn: loginMutation.isPending,
    errorProblem,
    currentUser: meQuery.data,
    isLoadingUser: meQuery.isLoading,
    logout: handleLogout,
    isAuthenticated: authService.isAuthenticated(),
    currentRole: authService.getCurrentRole(),
  };
}
