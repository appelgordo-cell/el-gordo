import { createContext, useContext } from "react";
export const Ctx = createContext({ yo: null, members: [], cambiarYo: () => {}, recargar: () => {} });
export const useApp = () => useContext(Ctx);
