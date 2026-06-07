import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST() {
  try {
    const existing = await prisma.author.count()
    if (existing > 0) {
      return NextResponse.json({ message: 'Ya existen datos, no se sobrescribieron.', skipped: true })
    }

    const garcia = await prisma.author.create({
      data: {
        name: 'Gabriel García Márquez',
        email: 'gabo@literatura.com',
        bio: 'Escritor y periodista colombiano, ganador del Premio Nobel de Literatura en 1982. Máximo exponente del realismo mágico.',
        nationality: 'Colombiana',
        birthYear: 1927,
        books: {
          create: [
            { title: 'Cien años de soledad', genre: 'Novela', publishedYear: 1967, pages: 417, description: 'La saga de la familia Buendía en el pueblo mítico de Macondo.' },
            { title: 'El amor en los tiempos del cólera', genre: 'Novela', publishedYear: 1985, pages: 348, description: 'Historia de amor entre Florentino Ariza y Fermina Daza a lo largo de décadas.' },
            { title: 'Crónica de una muerte anunciada', genre: 'Novela', publishedYear: 1981, pages: 131, description: 'El asesinato de Santiago Nasar, contado retrospectivamente por los habitantes del pueblo.' },
          ],
        },
      },
    })

    const allende = await prisma.author.create({
      data: {
        name: 'Isabel Allende',
        email: 'isabel@literatura.com',
        bio: 'Escritora chilena, una de las autoras de lengua española más leídas en el mundo. Conocida por sus novelas históricas y de ficción.',
        nationality: 'Chilena',
        birthYear: 1942,
        books: {
          create: [
            { title: 'La casa de los espíritus', genre: 'Novela', publishedYear: 1982, pages: 433, description: 'La saga de la familia Trueba a lo largo de cuatro generaciones en Chile.' },
            { title: 'Eva Luna', genre: 'Novela', publishedYear: 1987, pages: 349, description: 'La historia de Eva Luna, narradora y cuentista, en un país latinoamericano.' },
            { title: 'De amor y de sombra', genre: 'Novela', publishedYear: 1984, pages: 301, description: 'Una periodista y un fotógrafo descubren una masacre bajo una dictadura latinoamericana.' },
          ],
        },
      },
    })

    const vargas = await prisma.author.create({
      data: {
        name: 'Mario Vargas Llosa',
        email: 'vargas@literatura.com',
        bio: 'Escritor y político peruano, Premio Nobel de Literatura 2010. Figura central del "boom" latinoamericano.',
        nationality: 'Peruana',
        birthYear: 1936,
        books: {
          create: [
            { title: 'La ciudad y los perros', genre: 'Novela', publishedYear: 1963, pages: 408, description: 'La vida brutal en el Colegio Militar Leoncio Prado de Lima.' },
            { title: 'Conversación en La Catedral', genre: 'Novela', publishedYear: 1969, pages: 600, description: 'La corrupción del Perú durante la dictadura de Odría.' },
          ],
        },
      },
    })

    const borges = await prisma.author.create({
      data: {
        name: 'Jorge Luis Borges',
        email: 'borges@literatura.com',
        bio: 'Escritor argentino considerado una figura capital de la literatura en lengua castellana del siglo XX. Maestro del cuento fantástico.',
        nationality: 'Argentina',
        birthYear: 1899,
        books: {
          create: [
            { title: 'Ficciones', genre: 'Cuento', publishedYear: 1944, pages: 174, description: 'Colección de relatos que exploran laberintos, bibliotecas infinitas y mundos paralelos.' },
            { title: 'El aleph', genre: 'Cuento', publishedYear: 1949, pages: 203, description: 'Cuentos que mezclan lo real y lo fantástico con una precisión matemática.' },
            { title: 'El hacedor', genre: 'Poesía', publishedYear: 1960, pages: 110, description: 'Prosas y poemas que reflexionan sobre el tiempo, los espejos y la identidad.' },
          ],
        },
      },
    })

    return NextResponse.json({
      message: 'Datos de ejemplo creados exitosamente',
      authors: [garcia.name, allende.name, vargas.name, borges.name],
    })
  } catch (e) {
    console.error('POST /api/seed', e)
    return NextResponse.json({ error: 'Error al crear datos de ejemplo' }, { status: 500 })
  }
}

export async function DELETE() {
  try {
    await prisma.book.deleteMany()
    await prisma.author.deleteMany()
    return NextResponse.json({ message: 'Todos los datos eliminados' })
  } catch (e) {
    console.error('DELETE /api/seed', e)
    return NextResponse.json({ error: 'Error al limpiar datos' }, { status: 500 })
  }
}
