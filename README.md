# Log explorer

Search and export large web server logs. It is made with [Octoris](https://octoris.dusty.codes), to see how it does with a lot of data. One of the exports uses [Kyanite](https://kyanite.dusty.codes).

![A recording of the benchmark. The first export loads a million requests into memory, and the server doesn't answer for almost 5 seconds. Then the same file is streamed twice, and the server keeps answering within 10 ms.](images/benchmark.gif)

This exports a million requests in three ways, in real time. The first one loads everything into memory, and nobody else gets an answer for almost 5 seconds. The other two stream it, and nobody notices a thing.

## Running it

You need Node.js 24 or newer:

```sh
npm install
npm start
```

Then open http://localhost:3000. To see what it can do right away, go to "Benchmark", add the fake requests and press Run.

## Making logs

There is no need for real logs, this makes a file with a million fake requests:

```sh
npm run make-logs -- 1000000
```

You can find it in `data`. The same number always gives the same file, so you can compare two runs with each other.

## Importing

Open the app and pick a file, or send it with `curl`:

```sh
curl -T data/access-1000000.log http://localhost:3000/logs
```

It reads the "combined" and "common" formats, which nginx and Apache use. Lines in another format are skipped, and it shows how many there were.

The file goes into the database piece by piece, so it can be larger than your memory. When an import stops halfway, everything before that is kept. Importing the same file twice adds its requests twice, delete `data/logs.db` to start over.

## Searching

The home page searches by status, path, address and time. A status can also be a group, like `4xx` for everything from 400 to 499.

The same search gives JSON on `/api/requests`:

```sh
curl "http://localhost:3000/api/requests?status=5xx&path=/search"
```

You get 50 requests at a time. Use the `next` from the answer as `before` to get the ones after that.

A search goes through the database in small groups. That takes a little longer than one large query, but other visitors don't have to wait for it.

## Exporting

The link above the results downloads everything you searched for as a CSV file, not only the page you see. There are three versions that give the same file:

| Path | How it works |
|---|---|
| `/exports/stream` | Sends every group of rows as soon as it has them |
| `/exports/kyanite` | Does the same as the stream, with reusable steps from Kyanite |
| `/exports/memory` | Loads everything first, and then sends it. It is only here to compare with |

```sh
curl -o errors.csv "http://localhost:3000/exports/stream?status=5xx"
```

This is what a million rows (152 MB) cost on my computer:

| | Memory | Stream |
|---|---|---|
| Whole file | 4.8 seconds | 3.5 seconds |
| Until it starts | 4.5 seconds | 0.02 seconds |
| Most memory used by the server | 1,955 MB | 238 MB |
| Longest that everyone else had to wait | 4.5 seconds | 0.04 seconds |

The version with Kyanite costs about the same as the stream. Both send a whole group of rows at a time, which matters a lot: sending every row by itself took 15 seconds.

People can put anything in a log, also a formula for a spreadsheet. Those get a `'` in front of them, so they are shown as text.

## Benchmark

Open `/benchmark` and press Run. It downloads everything once with each version of the export, and shows what that does to the server while it happens:

- **Memory** that is really in use. Node.js holds on to more than that, so your system shows a higher number
- **Longest block**, how long the server could not do anything else
- **Slowest page**, how long someone else had to wait for the home page

When the database is empty, the page has a button that adds a million fake requests.

This is a run with a million requests:

![Two graphs. With everything in memory the server uses 1,458 MB, and the home page takes almost 5 seconds to open. Both streams stay close to zero.](images/benchmark.png)

Look at the line for Kyanite. You get the same speed of a stream for free with the full reusability of transducer functions, and that in this biz is what we call

[![Tim Heidecker whispers "It's free real estate"](https://static2.klipy.com/ii/39f2394ae36df6e199be9eb7c9fa1012/9a/d8/2XkMcv42.gif)](https://klipy.com/gifs/real-estate-its-free-real-estate)

## Trying it without installing anything

You can also run it in your browser, on a computer from GitHub:

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/octoris/log-explorer-example?quickstart=1)

This uses the free hours of your own GitHub account, and takes a while to start:

1. Create the codespace, and say that you trust the folder when it asks
2. Wait until the app opens in a new tab. Your browser may block that as a popup, so allow it or open the app from "Ports"
3. Go to "Benchmark", add the fake requests and press Run
4. Delete the codespace [on GitHub](https://github.com/codespaces) when you are done with it

Everything you download there goes over the internet, so the times say more about your connection. The memory and the longest block are still from the server. It uses 250,000 requests instead of a million, to keep the downloads small.
