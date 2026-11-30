let incidencies = [
    { 
        id: 1, 
        titol: "Sense connexió a internet", 
        descripcio: "El Wi-Fi de la sala de reunions no té accés a la xarxa.", 
        estat: "obert", 
        prioritat: "alta", 
        dataCreacio: "2025-10-01", 
        assignat: "Laura Vidal" 
    },
    { 
        id: 2, 
        titol: "Error en el correu corporatiu", 
        descripcio: "No es poden enviar arxius adjunts pesants.", 
        estat: "proces", 
        prioritat: "mitjana", 
        dataCreacio: "2025-10-02", 
        assignat: "Marc Soler" 
    },
    { 
        id: 3, 
        titol: "Instal·lació de teclat nou", 
        descripcio: "Substituir el teclat inalàmbric del despatx 4.", 
        estat: "tancat", 
        prioritat: "baixa", 
        dataCreacio: "2025-10-03", 
        assignat: "Elena Puig" 
    },
    { 
        id: 4, 
        titol: "Bloqueig de compte d'usuari", 
        descripcio: "El sistema demana restablir la contrasenya d'accés.", 
        estat: "obert", 
        prioritat: "alta", 
        dataCreacio: "2025-10-04", 
        assignat: "David Ferrer" 
    },
    { 
        id: 5, 
        titol: "Configuració d'accés remot", 
        descripcio: "Preparar la connexió VPN per a teletreball.", 
        estat: "proces", 
        prioritat: "mitjana", 
        dataCreacio: "2025-10-05", 
        assignat: "Sofia Roca" 
    }
];

//localstorage
const STORAGE_KEY = "gestor_incidencies_v1";

function carregarIncidencies() {
  const guardades = localStorage.getItem(STORAGE_KEY);
  if (!guardades) return incidencies;

  try {
    const parsed = JSON.parse(guardades);
    return Array.isArray(parsed) ? parsed : incidencies;
  } catch {
    return incidencies;
  }
}

function guardarIncidencies() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(incidencies));
}

//Carga las incidencias guardadas si existen
incidencies = carregarIncidencies();

//Declarar variables
const tablaBody = document.querySelector("#tabla");
const estatSelect = document.querySelector("#estat");
const prioritatSelect = document.querySelector("#prioritat");
const btnClear = document.querySelector(".inc-btn-netejar");
const modal = document.querySelector("#modal-incidencia");
const formIncidencia = document.querySelector("#form-incidencia");
const btnAbrirModal = document.querySelector("#incidencia");
const btnCerrarModal = document.querySelector("#btn-cerrar");
const btnCancelarModal = document.querySelector("#btn-cancelar");

let idEditando = null;

function abrirModal(incidencia = null) {
  if (incidencia) {
    idEditando = incidencia.id;
    document.querySelector("#titulo").value = incidencia.titol;
    document.querySelector("#descripcion").value = incidencia.descripcio;
    document.querySelector("#estat-form").value =
      incidencia.estat === "proces" ? "en-proces" : incidencia.estat;
    document.querySelector("#prioritat-form").value = incidencia.prioritat;
    document.querySelector("#asignado").value = incidencia.assignat;
  } else {
    idEditando = null;
    formIncidencia.reset();
  }

  modal.style.display = "block";
}

function cerrarModal() {
  modal.style.display = "none";
  formIncidencia.reset();
  idEditando = null;
}

if (btnAbrirModal) btnAbrirModal.addEventListener("click", () => abrirModal(null));
if (btnCerrarModal) btnCerrarModal.addEventListener("click", cerrarModal);
if (btnCancelarModal) btnCancelarModal.addEventListener("click", cerrarModal);

tablaBody.addEventListener("click", (e) => {
  const btnEditar = e.target.closest(".inc-btn-editar");
  const btnEliminar = e.target.closest(".inc-btn-eliminar");

  if (btnEliminar) {
    const id = Number(btnEliminar.dataset.id);
    if (confirm("Segur que vols eliminar aquesta incidència?")) {
      incidencies = incidencies.filter((inc) => inc.id !== id);
      guardarIncidencies();
      aplicarFiltros();
      actualitzarKPIs();
    }
  }

  if (btnEditar) {
    const id = Number(btnEditar.dataset.id);
    const incidenciaAEditar = incidencies.find((inc) => inc.id === id);
    if (incidenciaAEditar) abrirModal(incidenciaAEditar);
  }
});

//Guardar cambios al editar
formIncidencia.addEventListener("submit", (e) => {
  e.preventDefault();

  const estatRaw = document.querySelector("#estat-form").value;
  const estatNormalitzat = estatRaw === "en-proces" ? "proces" : estatRaw;

  const dadesForm = {
    titol: document.querySelector("#titulo").value.trim(),
    descripcio: document.querySelector("#descripcion").value.trim(),
    estat: estatNormalitzat,
    prioritat: document.querySelector("#prioritat-form").value.trim(),
    assignat: document.querySelector("#asignado").value.trim()
  };

  if (!dadesForm.titol || !dadesForm.assignat || !dadesForm.estat || !dadesForm.prioritat) {
    alert("Omple tots els camps obligatoris (títol, estat, prioritat i assignat).");
    return;
  }

  if (idEditando !== null) {
    incidencies = incidencies.map((inc) =>
      inc.id === idEditando ? { ...inc, ...dadesForm } : inc
    );
  } else {
    const nouId =
      incidencies.length > 0 ? Math.max(...incidencies.map((i) => i.id)) + 1 : 1;
    incidencies.push({
      id: nouId,
      ...dadesForm,
      dataCreacio: new Date().toISOString().slice(0, 10)
    });
  }

  guardarIncidencies();
  aplicarFiltros();
  actualitzarKPIs();
  cerrarModal();
});

function obtenirBadgeEstat(estat) {
  const net = (estat || "").toLowerCase().trim();
  if (net === "obert") return { classe: "inc-badge-obert", text: "Obert" };
  if (net === "proces" || net === "en procés" || net === "en-proces") {
    return { classe: "inc-badge-proces", text: "En Procés" };
  }
  return { classe: "inc-badge-tancat", text: "Tancat" };
}

function obtenirBadgePrioritat(prioritat) {
  const net = (prioritat || "").toLowerCase().trim();
  if (net === "alta") return { classe: "inc-badge-alta", text: "Alta" };
  if (net === "mitjana") return { classe: "inc-badge-mitjana", text: "Mitjana" };
  return { classe: "inc-badge-baixa", text: "Baixa" };
}

//Pintar tablas funcion
function pintarTabla(llista) {
  let tableTr = "";

  for (let i = 0; i < llista.length; i++) {
    const badgeEstat = obtenirBadgeEstat(llista[i].estat);
    const badgePrioritat = obtenirBadgePrioritat(llista[i].prioritat);

    tableTr += `<tr class="${llista[i].id}">`;
    tableTr += `<td>${llista[i].id}</td>`;
    tableTr += `<td>${llista[i].titol}</td>`;
    tableTr += `<td>${llista[i].descripcio}</td>`;
    tableTr += `<td><span class="inc-badge ${badgeEstat.classe}">${badgeEstat.text}</span></td>`;
    tableTr += `<td><span class="inc-badge ${badgePrioritat.classe}">${badgePrioritat.text}</span></td>`;
    tableTr += `<td>${llista[i].assignat}</td>`;
    tableTr += `<td>${llista[i].dataCreacio}</td>`;
    tableTr += `<td><button type="button" class="inc-btn-editar" data-id="${llista[i].id}">Editar</button> <button type="button" class="inc-btn-eliminar" data-id="${llista[i].id}">Eliminar</button></td>`;
    tableTr += `</tr>`;
  }

  tablaBody.innerHTML = tableTr;
}

// Alinea el value "en-proces" del <select> con "proces" del array
function normalitzarEstat(valor) {
  if (valor === "en-proces") return "proces";
  return valor.toLowerCase();
}

// Filtra por estado y prioridad y vuelve a pintar la tabla
function aplicarFiltros() {
  const estatSeleccionat = estatSelect.value;
  const prioritatSeleccionada = prioritatSelect.value;

  const incidenciesFiltrades = incidencies.filter((incidencia) => {
    const coincideixEstat =
      !estatSeleccionat ||
      estatSeleccionat === "tots" ||
      normalitzarEstat(incidencia.estat) === normalitzarEstat(estatSeleccionat);

    const coincideixPrioritat =
      !prioritatSeleccionada ||
      prioritatSeleccionada === "totes" ||
      incidencia.prioritat.toLowerCase() === prioritatSeleccionada.toLowerCase();

    return coincideixEstat && coincideixPrioritat;
  });

  pintarTabla(incidenciesFiltrades);
}

estatSelect.addEventListener("change", aplicarFiltros);
prioritatSelect.addEventListener("change", aplicarFiltros);

// Resetea filtros y muestra todas las incidencias
if (btnClear) {
  btnClear.addEventListener("click", () => {
    estatSelect.value = "";
    prioritatSelect.value = "";
    pintarTabla(incidencies);
  });
}

// Corrige el contador de #tancades que antes llamaba a IncidenciasProces()
function actualitzarKPIs() {
  document.querySelector("#total").innerHTML = incidencies.length;
  document.querySelector("#oberta").innerHTML = incidencies.filter((inc) => inc.estat === "obert").length;
  document.querySelector("#proces").innerHTML = incidencies.filter((inc) => inc.estat === "proces").length;
  document.querySelector("#tancades").innerHTML = incidencies.filter((inc) => inc.estat === "tancat").length;
}

pintarTabla(incidencies);
actualitzarKPIs();