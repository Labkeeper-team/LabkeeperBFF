package io.labkeeper.web.frontend.internal.controller

import org.springframework.beans.factory.annotation.Value
import org.springframework.core.io.ClassPathResource
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.http.server.reactive.ServerHttpRequest
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.server.ResponseStatusException
import java.net.URI

@RestController
class FrontendRedirectController(
    @Value($$"${io.labkeeper.host}") private val host: String,
) {
    @GetMapping("/qr/{version}")
    fun qr(): ResponseEntity<Unit> = ResponseEntity.status(HttpStatus.FOUND).location(URI.create(host)).build()

    /** One address per page: `/blog/` and `/blog` would otherwise be two URLs, and the slashed one is a 404. */
    @GetMapping(
        "/{page:about|blog|templates|privacy|soglas|sogl_yam|sogl_adv|sogl_ds|oferta}/",
        "/blog/{slug}/",
        "/templates/{slug}/",
    )
    fun withoutTrailingSlash(request: ServerHttpRequest): ResponseEntity<Unit> =
        movedTo(request.path.value().trimEnd('/'), request)

    /**
     * Labkeeper-team/LabkeeperEditor#317: visitors look for prices at the usual address,
     * and the site has them on `/tokens`.
     */
    @GetMapping("/pricing", "/pricing/")
    fun pricing(request: ServerHttpRequest): ResponseEntity<Unit> = movedTo("/tokens", request)

    /** Labkeeper-team/LabkeeperServer#849: image search still leads to the PNG files that became WebP. */
    @GetMapping("/assets/img/templates/{name:[a-z0-9-]+}.png")
    fun templateImage(@PathVariable name: String, request: ServerHttpRequest): ResponseEntity<Unit> {
        val path = "/assets/img/templates/$name.webp"
        if (!ClassPathResource("static$path").exists()) {
            throw ResponseStatusException(HttpStatus.NOT_FOUND)
        }
        return movedTo(path, request)
    }

    private fun movedTo(path: String, request: ServerHttpRequest): ResponseEntity<Unit> {
        val query = request.uri.rawQuery?.let { "?$it" }.orEmpty()
        return ResponseEntity.status(HttpStatus.MOVED_PERMANENTLY).location(URI.create(path + query)).build()
    }
}
