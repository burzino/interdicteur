import { mount } from "svelte";
import "./ui/tema.css";
import App from "./App.svelte";
import { stato } from "./ui/contesto";
import { applicaTema } from "./ui/tema";

applicaTema(stato.aspetto.tema);

const bersaglio = document.getElementById("app");
if (!bersaglio) throw new Error("Elemento #app mancante");

export default mount(App, { target: bersaglio });
