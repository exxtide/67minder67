#!/usr/bin/env python
"""
SCSS Compiler for Minder
Compiles all SCSS files to CSS without external dependencies.
Requires: pip install libsass
"""

import sass
import os
import sys

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SCSS_DIR = os.path.join(BASE_DIR, 'static', 'scss')
CSS_DIR = os.path.join(BASE_DIR, 'static', 'css')

def compile_scss():
    """Compile main.scss to main.css"""
    input_file = os.path.join(SCSS_DIR, 'main.scss')
    output_file = os.path.join(CSS_DIR, 'main.css')

    if not os.path.exists(input_file):
        print(f"ERROR: {input_file} not found!")
        sys.exit(1)

    os.makedirs(CSS_DIR, exist_ok=True)

    try:
        css_output = sass.compile(
            filename=input_file,
            output_style='compressed',
            include_paths=[SCSS_DIR]
        )

        with open(output_file, 'w', encoding='utf-8') as f:
            f.write(css_output)

        print(f"SUCCESS: Compiled {input_file} -> {output_file}")
        print(f"Output size: {len(css_output):,} bytes")

    except sass.CompileError as e:
        print(f"ERROR: SCSS compilation failed:")
        print(str(e))
        sys.exit(1)

if __name__ == '__main__':
    compile_scss()
