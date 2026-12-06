import { useCallback, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  getRedirectResult,
  GoogleAuthProvider,
  isSignInWithEmailLink,
  linkWithCredential,
  linkWithPopup,
  linkWithRedirect,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload,
  sendEmailVerification,
  sendSignInLinkToEmail,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  updatePassword,
  verifyBeforeUpdateEmail,
} from "firebase/auth";
import { firebaseAuth, firebaseConfigured } from "./firebase.js";

const EMAIL_LINK_EMAIL_KEY = "rng-infinite-email-link-email-v1";
export const AUTH_INITIALIZATION_TIMEOUT_MS = 3_000;
export const AUTH_INITIALIZATION_TIMEOUT_MESSAGE =
  "Your saved sign-in could not be checked yet. You can play locally now or try Cloud Account again; your device progress is safe.";

export function authInitializationTimeoutState(current) {
  return current?.ready
    ? current
    : {
        ready: true,
        user: null,
        error: AUTH_INITIALIZATION_TIMEOUT_MESSAGE,
      };
}

const emailLinkHref =
  typeof globalThis.location?.href === "string" ? globalThis.location.href : "";

export function emailLinkActionCodeSettings() {
  return {
    url: `${globalThis.location.origin}${globalThis.location.pathname}`,
    handleCodeInApp: true,
  };
}

// A Google link started with linkWithRedirect comes back through
// getRedirectResult, exactly like a plain sign-in. The credential carries the
// operation type, so a link can be told apart and reported as one.
export function linkOutcomeFromRedirect(credential) {
  const operationType = credential?.operationType;
  if (operationType !== "link") return null;
  return {
    ok: true,
    linked: true,
    providerId:
      credential?.providerId ??
      credential?.user?.providerData?.[0]?.providerId ??
      "google.com",
  };
}

function linkNoticeKey(profile) {
  return `rng-link-notice:${profile?.id ?? "device"}`;
}

export function readLinkNotice(profile) {
  try {
    const raw = globalThis.sessionStorage?.getItem(linkNoticeKey(profile));
    if (!raw) return null;
    globalThis.sessionStorage.removeItem(linkNoticeKey(profile));
    return typeof raw === "string" ? raw : null;
  } catch {
    return null;
  }
}

export function writeLinkNotice(profile, text) {
  try {
    globalThis.sessionStorage?.setItem(linkNoticeKey(profile), text);
  } catch {
    // Storage can be closed; the notice is a convenience, not a requirement.
  }
}

export function authMessage(error, fallback) {
  const messages = {
    "auth/account-exists-with-different-credential":
      "That email already has a different sign-in method. Sign in with it first, then connect Google from this profile to keep one save.",
    "auth/cancelled-popup-request":
      "Another sign-in window is already open. Finish it or try again.",
    "auth/credential-already-in-use":
      "That sign-in method belongs to a different game account. Sign in there instead; saves are never merged.",
    "auth/email-already-in-use":
      "An account with this email already exists. Sign in with that method first, then connect Google from the same profile.",
    "auth/invalid-login-credentials":
      "That email/password is incorrect. Check it and try again.",
    "auth/user-not-found":
      "No account was found for this email. Check the address or create an account.",
    "auth/wrong-password":
      "That email/password is incorrect. Check it and try again.",
    "auth/missing-email":
      "Google sign-in did not provide an email address. Try another sign-in option.",
    "auth/missing-password": "Enter your password to continue.",
    "auth/invalid-credential":
      "The email or password is incorrect or expired. Check it and try again.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/user-mismatch":
      "That credential does not match the signed-in account. Check it and try again.",
    "auth/user-token-expired":
      "Your sign-in expired. Sign in again and retry this change.",
    "auth/expired-action-code":
      "That email link expired. Request a new one and try again.",
    "auth/invalid-action-code":
      "That email link is not valid. Request a new one and try again.",
    "auth/invalid-continue-uri":
      "The email link points to a page that is not allowed. Check the Firebase authorised domains.",
    "auth/requires-recent-login":
      "For security, verify your sign-in again and retry this change.",
    "auth/too-many-requests": "Too many attempts. Wait a moment and try again.",
    "auth/network-request-failed":
      "Could not connect. Check your internet connection and try again.",
    "auth/operation-not-allowed":
      "This sign-in option isn’t available right now. Try another option or continue locally.",
    "auth/operation-not-supported-in-this-environment":
      "Google sign-in could not open. Allow pop-ups or try another browser.",
    "auth/popup-blocked":
      "Your device blocked Google sign-in. Allow pop-ups and try again.",
    "auth/popup-closed-by-user":
      "The Google sign-in window was closed before it finished.",
    "auth/provider-already-linked":
      "That sign-in method is already connected to this game account.",
    "auth/unauthorized-domain":
      "Online sign-in isn’t available on this site yet. Try again later or continue locally.",
    "auth/user-disabled":
      "This account cannot sign in right now. Contact support for help.",
    "auth/weak-password":
      "Choose a stronger password with at least 6 characters.",
  };
  return (
    messages[error?.code] ??
    fallback ??
    "Something went wrong. Please try again."
  );
}

function providerIds(user) {
  const ids = Array.isArray(user?.providers)
    ? user.providers
    : (user?.providerData ?? []).map((provider) => provider.providerId);
  return new Set(ids.filter((provider) => typeof provider === "string"));
}

export function requiresPasswordSetup(user) {
  const providers = providerIds(user);
  return providers.has("google.com") && !providers.has("password");
}

export function isEmailPasswordOnlyUser(user) {
  const providers = providerIds(user);
  return providers.has("password") && !providers.has("google.com");
}

export function isAuthReadyForCloud(auth) {
  return Boolean(auth?.ready && !auth.user?.passwordRequired);
}

function publicUser(user) {
  if (!user) return null;
  const providers = (user.providerData ?? []).map(
    (provider) => provider.providerId,
  );
  return {
    id: user.uid,
    email: user.email ?? "",
    providers,
    passwordRequired: requiresPasswordSetup(user),
    emailVerified: Boolean(user.emailVerified),
  };
}

function googleProvider() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return provider;
}

function shouldUseRedirect(error) {
  return [
    "auth/popup-blocked",
    "auth/operation-not-supported-in-this-environment",
  ].includes(error?.code);
}

export function useFirebaseAuth() {
  const [state, setState] = useState({
    ready: !firebaseConfigured,
    user: null,
    error: "",
  });

  const [emailLinkSignIn, setEmailLinkSignIn] = useState(null);

  const [pendingEmailLink, setPendingEmailLink] = useState(false);

  useEffect(() => {
    if (!firebaseAuth) {
      setState({ ready: true, user: null, error: "" });
      return undefined;
    }

    let active = true;
    let initializationTimer = setTimeout(() => {
      if (!active) return;
      setState(authInitializationTimeoutState);
    }, AUTH_INITIALIZATION_TIMEOUT_MS);
    const finishInitialization = () => {
      clearTimeout(initializationTimer);
      initializationTimer = null;
    };
    const unsubscribe = onAuthStateChanged(
      firebaseAuth,
      (user) => {
        if (!active) return;
        finishInitialization();
        setState((current) => ({
          ...current,
          ready: true,
          user: publicUser(user),
          error: "",
        }));
      },
      (error) => {
        if (!active) return;
        finishInitialization();
        setState({
          ready: true,
          user: null,
          error: authMessage(error, "Your sign-in could not be checked."),
        });
      },
    );
    getRedirectResult(firebaseAuth).then(
      (credential) => {
        if (!active || !credential?.user) return;
        finishInitialization();
        const link = linkOutcomeFromRedirect(credential);
        if (link) writeLinkNotice(publicUser(credential.user), "google");
        setState((current) => ({
          ...current,
          ready: true,
          user: publicUser(credential.user),
          error: "",
        }));
      },
      (error) => {
        if (!active || error?.code === "auth/no-auth-event") return;
        setState((current) => ({
          ...current,
          ready: true,
          error: authMessage(error, "Google sign-in could not be completed."),
        }));
      },
    );

    return () => {
      active = false;
      finishInitialization();
      unsubscribe();
    };
  }, []);

  const completeEmailLinkSignIn = useCallback(async (email) => {
    const address = String(email ?? "").trim();
    if (!address)
      return {
        ok: false,
        message: "Enter the email address the sign-in link was sent to.",
      };
    try {
      const credential = await signInWithEmailLink(
        firebaseAuth,
        address,
        emailLinkHref,
      );
      try {
        globalThis.localStorage.removeItem(EMAIL_LINK_EMAIL_KEY);
      } catch {}
      globalThis.history.replaceState(
        globalThis.history.state,
        "",
        globalThis.location.pathname,
      );
      setPendingEmailLink(false);
      setEmailLinkSignIn({ email: address, userId: credential.user.uid });
      setState({ ready: true, user: publicUser(credential.user), error: "" });
      return { ok: true };
    } catch (error) {
      setPendingEmailLink(false);
      const message = authMessage(
        error,
        "The email link could not be completed. Request a new one.",
      );
      setState((current) => ({ ...current, ready: true, error: message }));
      return { ok: false, message };
    }
  }, []);

  useEffect(() => {
    if (!firebaseAuth || !isSignInWithEmailLink(firebaseAuth, emailLinkHref))
      return undefined;
    let storedEmail = "";
    try {
      storedEmail = globalThis.localStorage.getItem(EMAIL_LINK_EMAIL_KEY) ?? "";
    } catch {}
    if (!storedEmail) {
      setPendingEmailLink(true);
      setState((current) => ({ ...current, ready: true }));
      return undefined;
    }
    completeEmailLinkSignIn(storedEmail);
    return undefined;
  }, [completeEmailLinkSignIn]);

  const signIn = useCallback(async (email, password) => {
    if (!firebaseAuth)
      return {
        ok: false,
        message:
          "Online sign-in is unavailable right now. You can continue locally.",
      };
    try {
      const credential = await signInWithEmailAndPassword(
        firebaseAuth,
        email.trim(),
        password,
      );
      const user = publicUser(credential.user);
      setState({ ready: true, user, error: "" });
      return { ok: true, user };
    } catch (error) {
      return {
        ok: false,
        message: authMessage(error, "Sign-in failed. Please try again."),
      };
    }
  }, []);

  const signUp = useCallback(async (email, password) => {
    if (!firebaseAuth)
      return {
        ok: false,
        message:
          "Online sign-up is unavailable right now. You can continue locally.",
      };
    try {
      const credential = await createUserWithEmailAndPassword(
        firebaseAuth,
        email.trim(),
        password,
      );

      let verificationMessage = "";
      try {
        await sendEmailVerification(credential.user);
      } catch (error) {
        verificationMessage = authMessage(
          error,
          "The confirmation email could not be sent. Ask for it again from your Cloud Account.",
        );
      }
      const user = publicUser(credential.user);
      setState({ ready: true, user, error: "" });
      return {
        ok: true,
        user,
        needsEmailConfirmation: true,
        verificationMessage,
      };
    } catch (error) {
      return {
        ok: false,
        message: authMessage(
          error,
          "Account creation failed. Please try again.",
        ),
      };
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!firebaseAuth)
      return {
        ok: false,
        message:
          "Online sign-in is unavailable right now. You can continue locally.",
      };
    try {
      const credential = await signInWithPopup(firebaseAuth, googleProvider());
      const user = publicUser(credential.user);
      setState({ ready: true, user, error: "" });
      return { ok: true, user };
    } catch (error) {
      if (shouldUseRedirect(error)) {
        try {
          await signInWithRedirect(firebaseAuth, googleProvider());
          return { ok: true, redirecting: true };
        } catch (redirectError) {
          return {
            ok: false,
            message: authMessage(
              redirectError,
              "Google sign-in could not be started. Please try again.",
            ),
          };
        }
      }
      return {
        ok: false,
        message: authMessage(error, "Google sign-in failed. Please try again."),
      };
    }
  }, []);

  const setPassword = useCallback(async (password, expectedUid) => {
    const user = firebaseAuth?.currentUser;
    if (!user || (expectedUid && user.uid !== expectedUid))
      return {
        ok: false,
        message:
          "The signed-in account changed. Sign in with Google again before adding a password.",
      };
    if (!user.email)
      return {
        ok: false,
        message: authMessage(
          { code: "auth/missing-email" },
          "A verified email is required to add a password.",
        ),
      };
    if (typeof password !== "string" || password.length < 6)
      return {
        ok: false,
        message: authMessage(
          { code: "auth/weak-password" },
          "Choose a stronger password with at least 6 characters.",
        ),
      };

    if (!requiresPasswordSetup(user)) {
      const currentUser = publicUser(user);
      setState({ ready: true, user: currentUser, error: "" });
      return { ok: true, user: currentUser };
    }

    try {
      const credential = EmailAuthProvider.credential(user.email, password);
      const result = await linkWithCredential(user, credential);
      const linkedUser = publicUser(result.user);
      const passwordUser = {
        ...linkedUser,
        providers: linkedUser.providers.includes("password")
          ? linkedUser.providers
          : [...linkedUser.providers, "password"],
        passwordRequired: false,
      };
      setState({ ready: true, user: passwordUser, error: "" });
      return { ok: true, user: passwordUser };
    } catch (error) {
      if (error?.code === "auth/provider-already-linked") {
        try {
          await user.reload();
          const refreshedUser = publicUser(user);
          if (!refreshedUser.passwordRequired) {
            setState({ ready: true, user: refreshedUser, error: "" });
            return { ok: true, user: refreshedUser };
          }
        } catch {}
      }
      return {
        ok: false,
        message: authMessage(error, "The password could not be added."),
      };
    }
  }, []);

  const connectGoogle = useCallback(async (expectedUid) => {
    const user = firebaseAuth?.currentUser;
    if (!user || (expectedUid && user.uid !== expectedUid))
      return {
        ok: false,
        message:
          "The signed-in account changed. Sign in to this game account before connecting Google.",
      };
    try {
      const credential = await linkWithPopup(user, googleProvider());
      const linkedUser = publicUser(credential.user);
      setState({ ready: true, user: linkedUser, error: "" });
      return { ok: true, user: linkedUser };
    } catch (error) {
      if (shouldUseRedirect(error)) {
        try {
          await linkWithRedirect(user, googleProvider());
          // The result only arrives after the page reloads, so record what is
          // pending and let the redirect handler confirm it.
          writeLinkNotice({ id: user.uid }, "google");
          return { ok: true, redirecting: true };
        } catch (redirectError) {
          return {
            ok: false,
            message: authMessage(
              redirectError,
              "Google could not be connected. Please try again.",
            ),
          };
        }
      }
      return {
        ok: false,
        message: authMessage(
          error,
          "Google could not be connected. Please try again.",
        ),
      };
    }
  }, []);

  const reauthenticateWithPassword = useCallback(
    async (password, expectedUid) => {
      const user = firebaseAuth?.currentUser;
      if (!user || (expectedUid && user.uid !== expectedUid))
        return {
          ok: false,
          message:
            "The signed-in account changed. Sign in again before continuing.",
        };
      if (!providerIds(user).has("password") || !user.email)
        return {
          ok: false,
          message: "This account does not have an email-and-password sign-in.",
        };
      if (typeof password !== "string" || !password)
        return {
          ok: false,
          message: "Enter your current password to continue.",
        };

      try {
        const credential = EmailAuthProvider.credential(user.email, password);
        const result = await reauthenticateWithCredential(user, credential);
        const refreshedUser = publicUser(result.user);
        setState({ ready: true, user: refreshedUser, error: "" });
        return { ok: true, user: refreshedUser };
      } catch (error) {
        return {
          ok: false,
          message: authMessage(error, "Your password could not be verified."),
        };
      }
    },
    [],
  );

  const reauthenticateWithGoogle = useCallback(async (expectedUid) => {
    const user = firebaseAuth?.currentUser;
    if (!user || (expectedUid && user.uid !== expectedUid))
      return {
        ok: false,
        message:
          "The signed-in account changed. Sign in again before continuing.",
      };
    if (!providerIds(user).has("google.com"))
      return {
        ok: false,
        message: "Google is not connected to this account.",
      };

    try {
      const credential = await reauthenticateWithPopup(user, googleProvider());
      const refreshedUser = publicUser(credential.user);
      setState({ ready: true, user: refreshedUser, error: "" });
      return { ok: true, user: refreshedUser };
    } catch (error) {
      return {
        ok: false,
        message: authMessage(
          error,
          "Google could not verify this account. Sign out and sign in again, then retry.",
        ),
      };
    }
  }, []);

  const changeEmail = useCallback(
    async (email, currentPassword, expectedUid) => {
      const user = firebaseAuth?.currentUser;
      if (
        !user ||
        (expectedUid && user.uid !== expectedUid) ||
        !isEmailPasswordOnlyUser(user)
      )
        return {
          ok: false,
          message:
            "Email changes are available only for email-and-password accounts that are not connected to Google.",
        };
      const nextEmail = typeof email === "string" ? email.trim() : "";
      if (!nextEmail)
        return { ok: false, message: "Enter the new email address." };
      if (nextEmail.toLowerCase() === user.email?.toLowerCase())
        return {
          ok: false,
          message: "Enter a different email address from the one you use now.",
        };
      if (typeof currentPassword !== "string" || !currentPassword)
        return {
          ok: false,
          message: "Enter your current password to continue.",
        };

      try {
        const credential = EmailAuthProvider.credential(
          user.email,
          currentPassword,
        );
        await reauthenticateWithCredential(user, credential);
        await verifyBeforeUpdateEmail(user, nextEmail);
        return { ok: true, email: nextEmail, needsVerification: true };
      } catch (error) {
        return {
          ok: false,
          message: authMessage(
            error,
            "The email address could not be changed.",
          ),
        };
      }
    },
    [],
  );

  const changePassword = useCallback(
    async (currentPassword, nextPassword, expectedUid) => {
      const user = firebaseAuth?.currentUser;
      if (
        !user ||
        (expectedUid && user.uid !== expectedUid) ||
        !isEmailPasswordOnlyUser(user)
      )
        return {
          ok: false,
          message:
            "Password changes are available only for email-and-password accounts that are not connected to Google.",
        };
      if (typeof currentPassword !== "string" || !currentPassword)
        return {
          ok: false,
          message: "Enter your current password to continue.",
        };
      if (typeof nextPassword !== "string" || nextPassword.length < 6)
        return {
          ok: false,
          message: authMessage(
            { code: "auth/weak-password" },
            "Choose a stronger password with at least 6 characters.",
          ),
        };
      if (nextPassword === currentPassword)
        return {
          ok: false,
          message: "Choose a different password from your current one.",
        };

      try {
        const credential = EmailAuthProvider.credential(
          user.email,
          currentPassword,
        );
        await reauthenticateWithCredential(user, credential);
        await updatePassword(user, nextPassword);
        const refreshedUser = publicUser(user);
        setState({ ready: true, user: refreshedUser, error: "" });
        return { ok: true, user: refreshedUser };
      } catch (error) {
        return {
          ok: false,
          message: authMessage(error, "The password could not be changed."),
        };
      }
    },
    [],
  );

  const deleteAccount = useCallback(async (expectedUid) => {
    const user = firebaseAuth?.currentUser;
    if (!user || (expectedUid && user.uid !== expectedUid))
      return {
        ok: false,
        message:
          "The signed-in account changed. Sign in again before deleting it.",
      };
    try {
      await deleteUser(user);
      setState({ ready: true, user: null, error: "" });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        message: authMessage(error, "The cloud account could not be deleted."),
      };
    }
  }, []);

  const startEmailLinkSignIn = useCallback(async (email) => {
    if (!firebaseAuth)
      return {
        ok: false,
        message: "Online sign-in is unavailable right now.",
      };
    const address = String(email ?? "").trim();
    if (!address)
      return { ok: false, message: "Enter the account email address." };
    try {
      globalThis.localStorage.setItem(EMAIL_LINK_EMAIL_KEY, address);
    } catch {}
    try {
      await sendSignInLinkToEmail(
        firebaseAuth,
        address,
        emailLinkActionCodeSettings(),
      );
      return { ok: true, email: address };
    } catch (error) {
      return {
        ok: false,
        message: authMessage(
          error,
          "The confirmation email could not be sent. Try again.",
        ),
      };
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    const user = firebaseAuth?.currentUser;
    if (!user)
      return {
        ok: false,
        message: "Sign in again before requesting another email.",
      };
    try {
      await sendEmailVerification(user);
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        message: authMessage(
          error,
          "The confirmation email could not be sent. Wait a moment and try again.",
        ),
      };
    }
  }, []);

  const refreshEmailVerification = useCallback(async () => {
    const user = firebaseAuth?.currentUser;
    if (!user) return { ok: false, verified: false };
    try {
      await reload(user);
      const refreshed = publicUser(user);
      setState((current) => ({ ...current, user: refreshed }));
      return { ok: true, verified: refreshed.emailVerified };
    } catch {
      return { ok: false, verified: Boolean(user.emailVerified) };
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!firebaseAuth) return { ok: true };
    try {
      await firebaseSignOut(firebaseAuth);
      setState({ ready: true, user: null, error: "" });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        message: authMessage(error, "Sign-out failed. Please try again."),
      };
    }
  }, []);

  return {
    configured: firebaseConfigured,
    ready: state.ready,
    user: state.user,
    error: state.error,
    emailLinkSignIn,
    pendingEmailLink,
    signIn,
    signUp,
    signInWithGoogle,
    startEmailLinkSignIn,
    completeEmailLinkSignIn,
    resendVerificationEmail,
    refreshEmailVerification,
    setPassword,
    connectGoogle,
    reauthenticateWithPassword,
    reauthenticateWithGoogle,
    changeEmail,
    changePassword,
    deleteAccount,
    signOut,
  };
}
