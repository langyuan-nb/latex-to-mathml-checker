# LaTeX to MathML checker

Paste a page of LaTeX and see how many of its equations convert to MathML, and which ones do not.

Try it: https://langyuan.pages.dev/latex-to-mathml

- It runs in your browser. The text is not uploaded.
- It reads `$...$`, `$$...$$`, `\(...\)`, `\[...\]`, `displaymath`, `math` and the common amsmath environments.
- It skips code samples (`verbatim`, `lstlisting`, `minted`, `\verb`), so a `$` in a listing is not counted as an equation.
- It reads your own `\newcommand`, `\def` and `\DeclareMathOperator` lines, including commands with a default first argument such as `\newcommand{\norm}[2][2]{...}`. `\def` works with plain parameters (`#1#2`) only.
- Each equation that fails is shown with the reason.

## Run it yourself

Download the files and open `index.html`. There is nothing to install.

## What we tested

We used Section 1.3 of *Basic Analysis* by Jiří Lebl, an openly licensed textbook. With the macros included, 208 of its 208 equations converted. Without them, 132 did. We have not tested the output with screen reader users yet.

A conversion without errors does not prove that the MathML means what the author meant. Compare each result with your original.

To make a whole tagged PDF from LaTeX, see our worked example: [textbook-to-accessible-pdf](https://github.com/langyuan-nb/textbook-to-accessible-pdf).

## Found an equation that should convert?

Please open an issue with the LaTeX. If you use a screen reader and something reads badly, we would like to know that too.

## Credits and licence

The conversion is done by [Temml](https://temml.org/) by Ron Kok, MIT licence (see `temml/LICENSE.txt`). Our own code is also under the MIT licence.

Made by [Langyuan](https://langyuan.pages.dev/), a small technical team in China that turns maths and science documents into accessible PDFs and web pages. We use AI tools in our work.
