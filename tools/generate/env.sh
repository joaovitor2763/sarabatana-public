# sourced by the .sh files here. T = working folder outside the repo (about 45 GB after making everything): T/image-to-3dlab, T/clean, T/out
export T=${ZARA3D:-$HOME/zarabatana-3d-tools}
export BLENDER=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
export G=${${(%):-%x}:A:h}; export REPO=${G:h:h} P=$T/image-to-3dlab/.venv/bin/python PYTHONPATH=$G
mkdir -p $T/clean $T/out
