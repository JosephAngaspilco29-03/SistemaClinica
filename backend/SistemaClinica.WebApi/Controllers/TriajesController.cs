using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SistemaClinica.Application.DTOs.Triajes;
using SistemaClinica.Application.Interfaces.Services;

namespace SistemaClinica.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class TriajesController : ControllerBase
{
    private readonly ITriajeService _triajeService;
    private readonly ICitaService _citaService;

    public TriajesController(ITriajeService triajeService, ICitaService citaService)
    {
        _triajeService = triajeService;
        _citaService = citaService;
    }

    // GET /api/Triajes
    [HttpGet]
    [Authorize(Roles = "Enfermero,Medico")]
    public async Task<IActionResult> ObtenerTodos()
    {
        var resultado = await _triajeService.ObtenerTodosAsync();
        var rol = User.FindFirstValue(ClaimTypes.Role);

        if (rol == "Medico")
        {
            var medicoIdStr = User.FindFirstValue("MedicoId");
            if (!int.TryParse(medicoIdStr, out var medicoId))
                return Forbid();

            var citas = await _citaService.ObtenerTodasAsync();
            var citasDelMedico = citas
                .Where(c => c.MedicoId == medicoId)
                .Select(c => c.Id)
                .ToHashSet();

            var filtrados = resultado.Where(t => citasDelMedico.Contains(t.CitaId)).ToList();
            return Ok(filtrados);
        }

        return Ok(resultado);
    }

    // GET /api/Triajes/{id}
    [HttpGet("{id}")]
    [Authorize(Roles = "Enfermero,Medico")]
    public async Task<IActionResult> ObtenerPorId(int id)
    {
        var triaje = await _triajeService.ObtenerPorIdAsync(id);

        if (triaje == null)
            return NotFound(new { mensaje = "Triaje no encontrado." });

        var rol = User.FindFirstValue(ClaimTypes.Role);
        if (rol == "Medico")
        {
            var medicoIdStr = User.FindFirstValue("MedicoId");
            if (!int.TryParse(medicoIdStr, out var medicoId))
                return Forbid();

            var cita = await _citaService.ObtenerPorIdAsync(triaje.CitaId);
            if (cita == null || cita.MedicoId != medicoId)
                return Forbid();
        }

        return Ok(triaje);
    }

    // GET /api/Triajes/cita/{citaId}
    [HttpGet("cita/{citaId}")]
    [Authorize(Roles = "Enfermero,Medico")]
    public async Task<IActionResult> ObtenerPorCitaId(int citaId)
    {
        var rol = User.FindFirstValue(ClaimTypes.Role);
        if (rol == "Medico")
        {
            var medicoIdStr = User.FindFirstValue("MedicoId");
            if (!int.TryParse(medicoIdStr, out var medicoId))
                return Forbid();

            var cita = await _citaService.ObtenerPorIdAsync(citaId);
            if (cita == null || cita.MedicoId != medicoId)
                return Forbid();
        }

        var triaje = await _triajeService.ObtenerPorCitaIdAsync(citaId);

        if (triaje == null)
            return NotFound(new { mensaje = "Triaje no encontrado para la cita indicada." });

        return Ok(triaje);
    }

    // POST /api/Triajes
    [HttpPost]
    [Authorize(Roles = "Enfermero")]
    public async Task<IActionResult> Crear([FromBody] CrearTriajeDto dto)
    {
        try
        {
            var triajeCreado = await _triajeService.CrearAsync(dto);
            return CreatedAtAction(nameof(ObtenerPorId), new { id = triajeCreado.Id }, triajeCreado);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { mensaje = ex.Message });
        }
    }

    // PUT /api/Triajes/{id}
    [HttpPut("{id}")]
    [Authorize(Roles = "Enfermero")]
    public async Task<IActionResult> Actualizar(int id, [FromBody] ActualizarTriajeDto dto)
    {
        try
        {
            var actualizado = await _triajeService.ActualizarAsync(id, dto);

            if (!actualizado)
                return NotFound(new { mensaje = "Triaje no encontrado." });

            return NoContent();
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { mensaje = ex.Message });
        }
    }
}
