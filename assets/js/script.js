const selectMoneda = document.querySelector("#moneda");
const inputMonto = document.querySelector("#monto");
const btnConvertir = document.querySelector("#btn-convertir");
const resultado = document.querySelector("#resultado");
const errorDOM = document.querySelector("#error");
const estadoGrafico = document.querySelector("#estado-grafico");

let indicadoresDisponibles = {};
let grafico = null;
let cacheSeries = {};

async function getIndicadores() {
  try {
    const res = await fetch("https://mindicador.cl/api");

    if (!res.ok) {
      throw new Error("No se pudieron obtener los indicadores.");
    }

    const data = await res.json();
    return data;
  } catch (error) {
    throw error;
  }
}

function cargarOpciones(indicadores) {
  indicadoresDisponibles = {
    dolar: indicadores.dolar,
    euro: indicadores.euro,
    uf: indicadores.uf
  };

  let opciones = `<option value="">Seleccione moneda</option>`;

  for (let codigo in indicadoresDisponibles) {
    opciones += `<option value="${codigo}">${indicadoresDisponibles[codigo].nombre}</option>`;
  }

  selectMoneda.innerHTML = opciones;
}

async function getSerieMoneda(tipoMoneda) {
  if (cacheSeries[tipoMoneda]) {
    return cacheSeries[tipoMoneda];
  }

  try {
    const res = await fetch(`https://mindicador.cl/api/${tipoMoneda}`);

    if (!res.ok) {
      throw new Error("No se pudo obtener el historial de la moneda.");
    }

    const data = await res.json();
    cacheSeries[tipoMoneda] = data;
    return data;
  } catch (error) {
    throw error;
  }
}

function prepararDatosGrafico(serie, nombreMoneda) {
  const ultimos10 = serie.slice(0, 10).reverse();

  const labels = ultimos10.map((item) => item.fecha.split("T")[0]);
  const data = ultimos10.map((item) => item.valor);

  return {
    type: "line",
    data: {
      labels: labels,
      datasets: [
        {
          label: `Historial últimos 10 días - ${nombreMoneda}`,
          borderColor: "#1f3b2d",
          backgroundColor: "#355e4c",
          pointBackgroundColor: "#1f3b2d",
          pointBorderColor: "#1f3b2d",
          data: data,
          tension: 0.25,
          fill: false
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          labels: {
            color: "#1f1f1f"
          }
        }
      },
      scales: {
        x: {
          ticks: {
            color: "#1f1f1f"
          },
          grid: {
            color: "rgba(31, 31, 31, 0.1)"
          }
        },
        y: {
          ticks: {
            color: "#1f1f1f"
          },
          grid: {
            color: "rgba(31, 31, 31, 0.1)"
          }
        }
      }
    }
  };
}

function renderGrafica(config) {
  const chartDOM = document.getElementById("myChart");

  if (grafico) {
    grafico.destroy();
  }

  grafico = new Chart(chartDOM, config);
}

function limpiarMonto(texto) {
  return texto.replace(/\./g, "").replace(/[^0-9]/g, "");
}

function formatearMiles(valor) {
  if (valor === "") {
    return "";
  }

  return Number(valor).toLocaleString("es-CL");
}

function obtenerMontoNumerico() {
  const valorLimpio = limpiarMonto(inputMonto.value);

  if (valorLimpio === "") {
    return 0;
  }

  return Number(valorLimpio);
}

async function convertirMoneda() {
  try {
    errorDOM.textContent = "";
    estadoGrafico.textContent = "";
    resultado.textContent = "...";

    const monto = obtenerMontoNumerico();
    const tipoMoneda = selectMoneda.value;

    if (monto <= 0 || tipoMoneda === "") {
      throw new Error("Debes ingresar un monto válido y seleccionar una moneda.");
    }

    const indicadorSeleccionado = indicadoresDisponibles[tipoMoneda];
    const valorMoneda = indicadorSeleccionado.valor;

    const conversion = monto / valorMoneda;

    resultado.textContent = `$ ${conversion.toLocaleString("es-CL", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;

    estadoGrafico.textContent = "Cargando gráfico...";

    const dataMoneda = await getSerieMoneda(tipoMoneda);
    const config = prepararDatosGrafico(dataMoneda.serie, indicadorSeleccionado.nombre);
    renderGrafica(config);

    estadoGrafico.textContent = "Gráfico actualizado correctamente.";
  } catch (error) {
    errorDOM.textContent = `Algo salió mal: ${error.message}`;
    estadoGrafico.textContent = "";
  }
}

async function init() {
  try {
    const indicadores = await getIndicadores();
    cargarOpciones(indicadores);
  } catch (error) {
    errorDOM.textContent = `Algo salió mal: ${error.message}`;
  }
}

inputMonto.addEventListener("input", function () {
  const valorLimpio = limpiarMonto(inputMonto.value);
  inputMonto.value = formatearMiles(valorLimpio);
});

btnConvertir.addEventListener("click", convertirMoneda);

init();