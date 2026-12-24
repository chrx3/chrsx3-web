package com.chrsx3.petfloat.engine.world

import com.chrsx3.petfloat.engine.room.RoomFurniture
import com.chrsx3.petfloat.engine.room.RoomLoader
import java.io.File
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.*
import org.junit.Test

/** Vuelca la isla de partida para dibujarla en la web: suelo, muros, agua y modelos, por estación y luz. */
class VolcarIsla {
    private val out = File(System.getenv("ISLA_OUT"))
    private fun png(name: String, w: Int, h: Int, at: (Int) -> Int) {
        val head = "P6\n$w $h\n255\n".toByteArray()
        val all = ByteArray(head.size + w * h * 3)
        head.copyInto(all)
        for (i in 0 until w * h) { val c = at(i); val p = head.size + i * 3; all[p] = (c shr 16).toByte(); all[p + 1] = (c shr 8).toByte(); all[p + 2] = c.toByte() }
        File(out, name.replace(".png", ".ppm")).writeBytes(all)
    }

    @Test fun volcar() {
        val furniture = RoomLoader.parseFurniture(File("src/main/assets/pets3d/room/furniture.json").readText()).associateBy { it.id } + WorldBuildings.all.associateBy { it.id }
        val layout = WorldLayout.START
        val meta = buildJsonObject {
            putJsonArray("things") {
                WorldMap(layout).things.forEach { t -> addJsonObject { put("id", t.piece); put("x", t.x); put("y", t.y); put("z", t.z); put("turn", t.turn); put("floats", t.spec.floats); put("place", t.place?.name) } }
            }
        }
        for (season in WorldSeason.entries) {
            val map = WorldMap(layout.copy(season = season))
            for (night in listOf(false, true)) {
                val look = WorldLook(night, season)
                val g = WorldGround(map, look)
                val tag = "${season.name.lowercase()}-${if (night) "noche" else "dia"}"
                png("suelo-$tag.png", g.columns, g.rows) { i ->
                    val c = g.cells[i]
                    when (c ushr 24) { 0xFF -> c and 0xFFFFFF; 0 -> 0; else -> c and 0xFFFFFF }
                }
                png("muro-$tag.png", g.wallLength, WorldGround.TALL) { i -> g.face[i] and 0xFFFFFF }
                png("orilla-$tag.png", g.wallLength, WorldGround.TALL) { i -> g.shore[i] and 0xFFFFFF }
                val colors = buildJsonObject {
                    putJsonArray("water") { g.water.forEach { add(it and 0xFFFFFF) } }
                    putJsonArray("bank") { g.bank.forEach { add(it and 0xFFFFFF) } }
                    put("rim", g.rim and 0xFFFFFF); put("crest", g.crest and 0xFFFFFF); put("open", g.open and 0xFFFFFF)
                    putJsonArray("tufts") { g.tufts.forEach { add(Math.round(it * 10) / 10f) } }
                    putJsonArray("tuftColors") { g.tuftColors.forEach { add(it and 0xFFFFFF) } }
                    putJsonObject("models") {
                        layout.things.map { it.piece }.distinct().forEach { id ->
                            val m = WorldDress.dress(furniture.getValue(id), look, false)
                            put(id, Json.parseToJsonElement(Json.encodeToString(RoomFurniture.serializer(), m)))
                        }
                    }
                }
                File(out, "datos-$tag.json").writeText(colors.toString())
                if (season == WorldSeason.SUMMER && !night) {
                    // Tipo y altura: 0 mar; si no, altura + 64, y +128 si es agua dulce.
                    png("altura.png", g.columns, g.rows) { i ->
                        val h = g.heights[i].toInt()
                        val v = if (h == -WorldMap.CLIFF) 0 else h + 64 + (if (g.cells[i] ushr 24 == 1) 128 else 0)
                        v shl 16 or (v shl 8) or v
                    }
                    // En qué columna del muro cae cada celda cercana a un corte.
                    png("filo.png", g.columns, g.rows) { i ->
                        val c = i % g.columns; val r = i / g.columns; val h = g.heights[i].toInt()
                        var low = 99; var inland = false
                        if (h > -WorldMap.CLIFF) for (dr in -3..3) for (dc in -3..3) {
                            val cc = c + dc; val rr = r + dr
                            if (cc !in 0 until g.columns || rr !in 0 until g.rows) continue
                            val o = g.heights[rr * g.columns + cc].toInt()
                            if (o < h) { low = minOf(low, o); if (o > -WorldMap.CLIFF) inland = true }
                        }
                        if (low == 99) 0 else {
                            val a = (c + 0.5f) / WorldGround.FINE - g.halfA
                            val b = ((r + 0.5f) / WorldGround.FINE - g.halfB) * WorldView.PITCH
                            (g.along(a, b, h == WorldMap.HILL && inland) + 1)
                        }
                    }
                    // Por dónde se camina, cada 4 unidades del mundo.
                    val step = 4f; val n = 160
                    val walk = StringBuilder()
                    for (j in 0 until n) { for (i in 0 until n) walk.append(if (map.walkable(i * step + 2f, j * step + 2f)) '1' else '0'); walk.append('\n') }
                    File(out, "camino.txt").writeText(walk.toString())
                    File(out, "meta.json").writeText(JsonObject(meta + mapOf("columns" to JsonPrimitive(g.columns), "rows" to JsonPrimitive(g.rows), "halfA" to JsonPrimitive(g.halfA), "halfB" to JsonPrimitive(g.halfB), "wall" to JsonPrimitive(g.wallLength), "tall" to JsonPrimitive(WorldGround.TALL), "startX" to JsonPrimitive(map.start.x), "startY" to JsonPrimitive(map.start.y))).toString())
                }
            }
        }
    }
}
