let mapa = null;
let mapaSeleccion = null;
let marcadorSeleccion = null;
let clienteActualMapa = null;
let evitarSeleccion = false;
let clientesSeleccionados = [];
let polylineRuta = null;

function cargarClientes() {
    const listaClientes = $("#listaClientes");
    listaClientes.empty();

    const clientes = JSON.parse(localStorage.getItem("clientes")) || [];

    if (mapa) {
        mapa.eachLayer((layer) => {
            if (layer instanceof L.Marker) mapa.removeLayer(layer);
        });
    }

    if (clientes.length === 0) {
        listaClientes.append('<li>No hay clientes registrados.</li>');

        if (mapa) mapa.setView([25.590556, -99.9902], 12);
        clienteActualMapa = null;

        if (marcadorSeleccion) {
            marcadorSeleccion.remove();
            marcadorSeleccion = null;
        }

        return;
    }

    if (!mapa) {
        mapa = L.map("mapa").setView([25.590556, -99.9902], 12);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19 }).addTo(mapa);
    }

    clientes.forEach((cliente, contador) => {
        listaClientes.append(`
            <li class="cliente" data-contador="${contador}">
                <strong><i class="fas fa-user"></i> ${cliente.nombre}</strong><br>
                <i class="fas fa-envelope"></i> ${cliente.correo}<br>
                <i class="fas fa-building"></i> ${cliente.empresa}<br>
                <i class="fas fa-map-marker-alt"></i> Coordenadas: ${cliente.latitud}, ${cliente.longitud}<br>
                <button class="btnEliminar" data-contador="${contador}">
                    <i class="fas fa-trash-alt"></i> Eliminar
                </button>
            </li>
        `);

        const lat = parseFloat(cliente.latitud);
        const lng = parseFloat(cliente.longitud);
        L.marker([lat, lng]).addTo(mapa).bindPopup(cliente.nombre);

    });

    if (!evitarSeleccion) {
        const group = new L.featureGroup(
            clientes.map(c => L.marker([parseFloat(c.latitud), parseFloat(c.longitud)]))
        );
        mapa.fitBounds(group.getBounds().pad(0.5));
    }


    $(".cliente").click(function (evento) {
        if (evitarSeleccion) return;
        if ($(evento.target).hasClass("btnEliminar")) return;

        const contador = $(this).data("contador");
        const cliente = clientes[contador];

        const yaSeleccionado = $(this).hasClass("seleccionado");

        if (yaSeleccionado) {

            $(this).removeClass("seleccionado");
            $(this).find(".numeroSeleccion").remove();

            clientesSeleccionados = clientesSeleccionados.filter(c => c.contador !== contador);
        } else {

            $(this).addClass("seleccionado");

            clientesSeleccionados.push({
                contador: contador,
                data: cliente
            });
        }

        $(".numeroSeleccion").remove();
        clientesSeleccionados.forEach((item, index) => {
            const li = $(`.cliente[data-contador="${item.contador}"]`);
            li.append(`<span class="numeroSeleccion">${index + 1}</span> `);
        });

        if (polylineRuta) {
            mapa.removeLayer(polylineRuta);
            polylineRuta = null;
        }

        if (clientesSeleccionados.length >= 2) {
            let puntos = clientesSeleccionados.map(c => [
                parseFloat(c.data.latitud),
                parseFloat(c.data.longitud)
            ]);

            polylineRuta = L.polyline(puntos, { color: "red", weight: 4 }).addTo(mapa);
            mapa.fitBounds(polylineRuta.getBounds().pad(0.4));
        }

        actualizarDistancia();

    });

    $(".btnEliminar").click(function () {
        const contador = $(this).data("contador");

        if (confirm("¿Estás seguro de eliminar este cliente?")) {
            clientes.splice(contador, 1);
            localStorage.setItem("clientes", JSON.stringify(clientes));

            clienteActualMapa = null;
            evitarSeleccion = true;

            $(".cliente").removeClass("seleccionado");

            clientesSeleccionados = [];
            if (polylineRuta) {
                mapa.removeLayer(polylineRuta);
                polylineRuta = null;
            }

            if (marcadorSeleccion) {
                marcadorSeleccion.remove();
                marcadorSeleccion = null;
            }

            cargarClientes();
            actualizarDistancia();
        }
    });

    evitarSeleccion = false;

}

$("#formCliente").on("submit", function (evento) {
    evento.preventDefault();

    const cliente = {
        nombre: $("#nombre").val(),
        correo: $("#correo").val(),
        empresa: $("#empresa").val(),
        latitud: $("#latitud").val(),
        longitud: $("#longitud").val()
    }

    let clientes = JSON.parse(localStorage.getItem("clientes")) || [];
    clientes.push(cliente);
    localStorage.setItem("clientes", JSON.stringify(clientes));

    alert("Cliente guardado correctamente");
    this.reset();
    cargarClientes();

    $("#modalAgregarCliente").modal('hide');
});


document.getElementById("modalAgregarCliente").addEventListener("shown.bs.modal", function () {

    if (!mapaSeleccion) {
        mapaSeleccion = L.map("mapaSeleccion").setView([25.590556, -99.9902], 12);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19
        }).addTo(mapaSeleccion);

        mapaSeleccion.on("click", function (e) {
            let lat = e.latlng.lat.toFixed(6);
            let lng = e.latlng.lng.toFixed(6);

            document.getElementById("latitud").value = lat;
            document.getElementById("longitud").value = lng;

            if (marcadorSeleccion) marcadorSeleccion.remove();

            marcadorSeleccion = L.marker([lat, lng]).addTo(mapaSeleccion);
        });
    }

    setTimeout(() => mapaSeleccion.invalidateSize(), 300);
});

$(document).ready(function () {
    cargarClientes();
});

function calcularDistanciaTotal() {
    if (!polylineRuta) return 0;
    const latlngs = polylineRuta.getLatLngs();
    let distancia = 0;
    for (let i = 0; i < latlngs.length - 1; i++) {
        distancia += latlngs[i].distanceTo(latlngs[i + 1]);
    }
    return (distancia / 1000).toFixed(2);
}

function actualizarDistancia() {
    const distancia = calcularDistanciaTotal();
    document.getElementById("distanciaTotal").innerText = `${distancia} km`;
}

document.getElementById("btnLimpiarRuta").addEventListener("click", function () {
    if (polylineRuta) { mapa.removeLayer(polylineRuta); polylineRuta = null; }
    if (confirm("¿Estás seguro de eliminar la ruta seleccionada?")) {
        if (polylineRuta) {
            mapa.removeLayer(polylineRuta);
            polylineRuta = null;
        }

        $(".cliente").removeClass("seleccionado");
        $(".numeroSeleccion").remove();
        clientesSeleccionados = [];

        document.getElementById("distanciaTotal").innerText = "0 km";
    }
});