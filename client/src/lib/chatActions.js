import { createContext, useContext } from "react";

/**
 * Actions deep components (code blocks inside Markdown) can call without threading props
 * through the memoised Markdown renderer. ChatPage provides them.
 *   debugCode({ code, language, error }): put the code and its error in the composer in Debug mode.
 */
export const ChatActionsContext = createContext({ debugCode: null });
export const useChatActions = () => useContext(ChatActionsContext);
